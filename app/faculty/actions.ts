"use server";

import { createHash, randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import {
  ATTENDANCE_THRESHOLD,
  CHECKIN_WINDOW_SECONDS,
  SESSION_CODE_SECONDS,
  checkinClosesAt,
  isCheckinWindowOpen,
  recordAudit,
  todayInChina,
} from "@/lib/staff";

/**
 * Every action below starts with `requireRole("faculty")` and then proves that
 * the class or session belongs to the signed-in teacher. The interface hides
 * buttons a teacher may not press, but hiding is not security: the server has
 * to refuse as well, and Row Level Security is the last of the three.
 */
async function ownedClass(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  facultyId: string,
  classId: string,
) {
  const { data } = await supabase
    .from("classes")
    .select("id, code, name, faculty_id")
    .eq("id", classId)
    .maybeSingle();

  if (!data || data.faculty_id !== facultyId) {
    throw new Error("That class is not assigned to you.");
  }
  return data as { id: string; code: string; name: string };
}

async function ownedSession(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  facultyId: string,
  sessionId: string,
) {
  // The geofence columns arrive with db/student-modules.sql. Ask for them, and
  // fall back to the base columns when the migration has not run yet, so the
  // console still works on an older database instead of claiming the session
  // has vanished.
  const base =
    "id, class_id, topic, session_date, status, code_expires_at, code_window_secs, starts_at";
  const extended = `${base}, classroom_lat, classroom_lng, geofence_metres, checkin_closes_at`;

  let data: Record<string, unknown> | null = null;
  let error: { message: string } | null = null;

  {
    const first = await supabase
      .from("sessions")
      .select(extended)
      .eq("id", sessionId)
      .maybeSingle();
    data = (first.data as unknown as Record<string, unknown> | null) ?? null;
    error = first.error;
  }

  if (
    error &&
    /classroom_lat|classroom_lng|geofence_metres|column/i.test(error.message)
  ) {
    const fallback = await supabase
      .from("sessions")
      .select(base)
      .eq("id", sessionId)
      .maybeSingle();
    data = (fallback.data as unknown as Record<string, unknown> | null) ?? null;
    error = fallback.error;
  }

  if (!data) throw new Error("That session does not exist any more.");
  const klass = await ownedClass(supabase, facultyId, data.class_id as string);
  return {
    ...(data as unknown as {
      id: string;
      class_id: string;
      topic: string | null;
      session_date: string;
      status: string;
      code_expires_at: string | null;
      code_window_secs: number | null;
      starts_at: string | null;
    }),
    class_code: klass.code,
    classroom_lat:
      ((data as Record<string, unknown>).classroom_lat as number | null) ??
      null,
    classroom_lng:
      ((data as Record<string, unknown>).classroom_lng as number | null) ??
      null,
    geofence_metres:
      ((data as Record<string, unknown>).geofence_metres as number | null) ??
      null,
    checkin_closes_at:
      ((data as Record<string, unknown>).checkin_closes_at as string | null) ??
      null,
  };
}

function hash(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

/**
 * `randomInt` is cryptographically strong and unbiased, unlike `% 1_000_000`
 * on a 32-bit value. The six digits exist in this process and in the teacher's
 * browser for one rotation; the database only ever receives the hash.
 */
function freshCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export type ActionState = {
  ok: boolean;
  message: string;
  id?: string;
  /** The current six-digit code, returned from the server that generated it. */
  code?: string;
};

/* ------------------------------------------------------------------ *
 * Attendance sessions
 * ------------------------------------------------------------------ */

/**
 * Opens a session and publishes the first rotating code.
 *
 * The six digits are generated on the server and returned to the teacher's
 * console; the database only ever keeps the SHA-256 of the code, never the code
 * itself. `code_expires_at` is the single source of truth for whether a
 * student's code is still valid, so a clock on a student's phone cannot keep an
 * old code alive. The whole check-in window closes two minutes after opening.
 */
export async function openSession(input: {
  classId: string;
  topic: string;
  date: string;
  lat: number | null;
  lng: number | null;
}): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");
  const klass = await ownedClass(supabase, user.id, input.classId);

  // One live session per class at a time. Two tabs (or a double click) would
  // otherwise create two open sessions for the same lesson, and once they are
  // closed both count as "held" in the attendance statistics.
  const { data: alreadyOpen } = await supabase
    .from("sessions")
    .select("id, topic")
    .eq("class_id", klass.id)
    .eq("status", "open")
    .limit(1)
    .maybeSingle();

  if (alreadyOpen) {
    return {
      ok: false,
      message: `A session is already open for ${klass.code}${
        (alreadyOpen as { topic?: string | null }).topic
          ? ` (“${(alreadyOpen as { topic?: string | null }).topic}”)`
          : ""
      }. Close it before opening another one.`,
    };
  }

  const code = freshCode();
  const startedAt = new Date();
  const expires = new Date(startedAt.getTime() + SESSION_CODE_SECONDS * 1000);
  const deadline = checkinClosesAt(startedAt);
  const base = {
    class_id: klass.id,
    topic: input.topic.trim() || "Class session",
    session_date: input.date || todayInChina(),
    status: "open" as const,
    code_hash: hash(code),
    code_expires_at: expires.toISOString(),
    code_window_secs: SESSION_CODE_SECONDS,
    created_by: user.id,
    starts_at: startedAt.toISOString(),
  };

  // The classroom point and the two-minute deadline are optional columns from
  // db/student-modules.sql and db/fahim-attendance-quiz.sql. Opening a session
  // must not fail on a database where one of the migrations has not run yet:
  // the student action falls back to starts_at for the window.
  let created = await supabase
    .from("sessions")
    .insert({
      ...base,
      classroom_lat: input.lat,
      classroom_lng: input.lng,
      geofence_metres: 150,
      checkin_closes_at: deadline,
    })
    .select("id")
    .single();

  let geofenceStored = true;
  let deadlineStored = true;

  if (
    created.error &&
    /checkin_closes_at|column .* does not exist/i.test(created.error.message)
  ) {
    deadlineStored = false;
    created = await supabase
      .from("sessions")
      .insert({
        ...base,
        classroom_lat: input.lat,
        classroom_lng: input.lng,
        geofence_metres: 150,
      })
      .select("id")
      .single();
  }

  if (
    created.error &&
    /classroom_lat|geofence_metres|column .* does not exist/i.test(
      created.error.message,
    )
  ) {
    geofenceStored = false;
    created = await supabase
      .from("sessions")
      .insert(base)
      .select("id")
      .single();
  }

  if (created.error || !created.data) {
    return {
      ok: false,
      message: created.error?.message ?? "Could not open the session.",
    };
  }

  await recordAudit(supabase, user.id, "create", "sessions", created.data.id, {
    class: klass.code,
    topic: base.topic,
    geofence: geofenceStored,
    checkin_window: deadlineStored ? CHECKIN_WINDOW_SECONDS : "starts_at fallback",
  });

  // Tell only students enrolled in this class that attendance is open.
  // Never include the rotating code: the code is proof that the teacher showed
  // it in the room. Sending it to phones would let anyone mark from anywhere.
  const { data: members } = await supabase
    .from("class_members")
    .select("student_id")
    .eq("class_id", klass.id);

  for (const member of members ?? []) {
    await supabase.rpc("notify_user", {
      target_id: member.student_id,
      kind: "attendance",
      title: `Attendance open: ${klass.code}`,
      body: `${base.topic}. Open Attendance, verify your location and enter the code shown by your teacher in the classroom.`,
      link: "/student/attendance",
    });
  }

  revalidatePath("/faculty");
  revalidatePath("/faculty/attendance");
  revalidatePath(`/faculty/classes/${klass.id}`);

  return {
    ok: true,
    id: created.data.id,
    code,
    message: geofenceStored
      ? `Session open. Class members were notified without the code. It changes every ${SESSION_CODE_SECONDS} seconds, and check-in closes after ${CHECKIN_WINDOW_SECONDS / 60} minutes.`
      : "Session open. Class members were notified without the code; it changes here every 30 seconds. Check-in closes after two minutes, and this database has no geofence columns yet, so distance is not checked.",
  };
}

/**
 * Publishes the next code in the rotation for a session that is open.
 * The new digits are generated here, so a client cannot choose or predict one.
 */
export async function rotateSessionCode(
  sessionId: string,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");
  const session = await ownedSession(supabase, user.id, sessionId);

  if (session.status !== "open") {
    return { ok: false, message: "That session is not open." };
  }
  if (!isCheckinWindowOpen(session)) {
    return {
      ok: false,
      message:
        "The two-minute check-in window has closed. Mark students manually or close the session.",
    };
  }

  const code = freshCode();
  const expires = new Date(Date.now() + SESSION_CODE_SECONDS * 1000);
  const { error } = await supabase
    .from("sessions")
    .update({
      code_hash: hash(code),
      code_expires_at: expires.toISOString(),
    })
    .eq("id", sessionId);

  if (error) return { ok: false, message: error.message };
  return { ok: true, code, message: "Code updated." };
}

/**
 * Closes a session and writes the missing rows as absent.
 *
 * Without this step a class that never marks would silently look perfect: the
 * percentage is attended ÷ held, so a student who ignored every class simply
 * would not appear. Absent rows make the record honest and are what the
 * at-risk list counts.
 */
export async function closeSession(sessionId: string): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");
  const session = await ownedSession(supabase, user.id, sessionId);

  if (session.status === "closed") {
    return { ok: true, message: "That session was already closed." };
  }

  const { error } = await supabase
    .from("sessions")
    .update({
      status: "closed",
      ends_at: new Date().toISOString(),
      code_hash: null,
      code_expires_at: null,
    })
    .eq("id", sessionId);

  if (error) return { ok: false, message: error.message };

  const [{ data: members }, { data: marked }] = await Promise.all([
    supabase
      .from("class_members")
      .select("student_id")
      .eq("class_id", session.class_id),
    supabase
      .from("attendance")
      .select("student_id")
      .eq("session_id", sessionId),
  ]);

  const already = new Set(
    (marked ?? []).map((row) => row.student_id as string),
  );
  const absent = (members ?? [])
    .map((row) => row.student_id as string)
    .filter((id) => !already.has(id));

  if (absent.length > 0) {
    await supabase.from("attendance").upsert(
      absent.map((studentId) => ({
        session_id: sessionId,
        student_id: studentId,
        status: "absent" as const,
        method: "manual" as const,
        marked_by: user.id,
        note: "Not marked before the session closed.",
      })),
      { onConflict: "session_id,student_id", ignoreDuplicates: true },
    );
  }

  await recordAudit(supabase, user.id, "update", "sessions", sessionId, {
    status: "closed",
    absent_written: absent.length,
  });

  revalidatePath("/faculty");
  revalidatePath("/faculty/attendance");
  revalidatePath(`/faculty/classes/${session.class_id}`);

  return {
    ok: true,
    message:
      absent.length > 0
        ? `Session closed. ${absent.length} student${absent.length === 1 ? "" : "s"} recorded absent.`
        : "Session closed. Everyone was accounted for.",
  };
}

/** A teacher's own correction: present, late, absent or excused. */
export async function markStudent(input: {
  sessionId: string;
  studentId: string;
  status: "present" | "late" | "absent" | "excused";
}): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  if (!["present", "late", "absent", "excused"].includes(input.status)) {
    return { ok: false, message: "Choose present, late, absent or excused." };
  }

  const session = await ownedSession(supabase, user.id, input.sessionId);

  // A teacher may only mark a student who is actually on this class roster,
  // even though the policy would technically allow any profile id.
  const { data: member } = await supabase
    .from("class_members")
    .select("student_id")
    .eq("class_id", session.class_id)
    .eq("student_id", input.studentId)
    .maybeSingle();

  if (!member) {
    return { ok: false, message: "That student is not on this class roster." };
  }

  const { error } = await supabase.from("attendance").upsert(
    {
      session_id: input.sessionId,
      student_id: input.studentId,
      status: input.status,
      method: "manual" as const,
      marked_by: user.id,
    },
    { onConflict: "session_id,student_id" },
  );

  if (error) return { ok: false, message: error.message };

  await recordAudit(
    supabase,
    user.id,
    "update",
    "attendance",
    input.sessionId,
    {
      student: input.studentId,
      status: input.status,
    },
  );

  revalidatePath("/faculty/attendance");
  revalidatePath(`/faculty/classes/${session.class_id}`);
  return { ok: true, message: "Attendance updated." };
}

/* ------------------------------------------------------------------ *
 * Notices
 * ------------------------------------------------------------------ */

export async function publishNotice(formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const classId = String(formData.get("class_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const pinned = formData.get("pinned") === "on";
  const aiSummary = String(formData.get("ai_summary") ?? "").trim();

  if (!classId)
    return { ok: false, message: "Choose the class this notice is for." };
  if (title.length < 3) return { ok: false, message: "Write a title." };
  if (body.length < 10) {
    return {
      ok: false,
      message: "Write the notice itself (at least 10 characters).",
    };
  }

  const klass = await ownedClass(supabase, user.id, classId);

  const { data, error } = await supabase
    .from("notices")
    .insert({
      class_id: klass.id,
      author_id: user.id,
      title,
      body,
      ai_summary: aiSummary || null,
      is_pinned: pinned,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not publish." };
  }

  await recordAudit(supabase, user.id, "create", "notices", data.id, {
    class: klass.code,
    title,
    pinned,
    ai_summary: Boolean(aiSummary),
  });

  revalidatePath("/faculty/notices");
  revalidatePath("/faculty");
  return { ok: true, message: "Notice published to the class." };
}

export async function toggleNoticePin(noticeId: string): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const { data } = await supabase
    .from("notices")
    .select("id, class_id, is_pinned")
    .eq("id", noticeId)
    .maybeSingle();

  if (!data) return { ok: false, message: "That notice does not exist." };
  await ownedClass(supabase, user.id, data.class_id as string);

  const { error } = await supabase
    .from("notices")
    .update({ is_pinned: !data.is_pinned })
    .eq("id", noticeId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/faculty/notices");
  revalidatePath("/faculty");
  return {
    ok: true,
    message: data.is_pinned ? "Notice unpinned." : "Notice pinned to the top.",
  };
}

export async function deleteNotice(noticeId: string): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const { data } = await supabase
    .from("notices")
    .select("id, class_id, title")
    .eq("id", noticeId)
    .maybeSingle();

  if (!data) return { ok: false, message: "That notice does not exist." };
  await ownedClass(supabase, user.id, data.class_id as string);

  const { error } = await supabase.from("notices").delete().eq("id", noticeId);
  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "notices", noticeId, {
    title: data.title,
  });

  revalidatePath("/faculty/notices");
  revalidatePath("/faculty");
  return { ok: true, message: "Notice withdrawn." };
}

/* ------------------------------------------------------------------ *
 * Leave decisions
 * ------------------------------------------------------------------ */

export async function reviewLeave(formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  if (!["approved", "rejected", "needs_info"].includes(decision)) {
    return { ok: false, message: "Choose a decision." };
  }
  if (decision !== "approved" && note.length < 3) {
    return {
      ok: false,
      message: "A rejection or a question needs a short note for the student.",
    };
  }

  const { data } = await supabase
    .from("leave_requests")
    .select("id, class_id, student_id, from_date, to_date")
    .eq("id", id)
    .maybeSingle();

  if (!data) return { ok: false, message: "That request does not exist." };
  if (data.class_id) {
    await ownedClass(supabase, user.id, data.class_id as string);
  } else {
    // A request addressed to "all classes" has no class_id. It is still only
    // visible to a teacher of that student, and the same rule is applied here.
    const { data: memberships } = await supabase
      .from("class_members")
      .select("class_id")
      .eq("student_id", data.student_id);
    const studentClassIds = (memberships ?? []).map(
      (row) => row.class_id as string,
    );
    const { data: owned } = studentClassIds.length
      ? await supabase
          .from("classes")
          .select("id")
          .eq("faculty_id", user.id)
          .in("id", studentClassIds)
          .limit(1)
          .maybeSingle()
      : { data: null };
    if (!owned) {
      return {
        ok: false,
        message: "That student is not in a class you teach.",
      };
    }
  }

  const { error } = await supabase
    .from("leave_requests")
    .update({
      status: decision,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      review_note: note || null,
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  // Best effort: the notifications table only lets a person write to their own
  // row until db/faculty-admin.sql widens that to the class teacher.
  try {
    await supabase.from("notifications").insert({
      user_id: data.student_id,
      kind: "leave",
      title:
        decision === "approved"
          ? "Leave approved"
          : decision === "rejected"
            ? "Leave not approved"
            : "Your leave request needs more information",
      body: note || undefined,
      link: "/student/leave",
    });
  } catch {
    // The decision is saved; the alert is a convenience.
  }

  await recordAudit(supabase, user.id, "update", "leave_requests", id, {
    status: decision,
    student: data.student_id,
  });

  revalidatePath("/faculty/leave");
  revalidatePath("/faculty");
  return {
    ok: true,
    message:
      decision === "approved"
        ? "Approved. The student can see the decision now."
        : decision === "rejected"
          ? "Rejected, with your note."
          : "Sent back for more information.",
  };
}

/* ------------------------------------------------------------------ *
 * Class roster
 * ------------------------------------------------------------------ */

export async function addStudentToClass(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const classId = String(formData.get("class_id") ?? "");
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  await ownedClass(supabase, user.id, classId);

  if (!email.includes("@"))
    return { ok: false, message: "Enter the student's email." };

  const { data: student } = await supabase
    .from("profiles")
    .select("id, full_name, role, university")
    .eq("email", email)
    .maybeSingle();

  if (!student) {
    return { ok: false, message: "No account uses that email address." };
  }
  if (student.role !== "student") {
    return { ok: false, message: "That account is not a student." };
  }

  const { error } = await supabase
    .from("class_members")
    .insert({ class_id: classId, student_id: student.id });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? "That student is already in the class."
          : error.message,
    };
  }

  await recordAudit(supabase, user.id, "create", "class_members", classId, {
    student: student.id,
  });

  revalidatePath(`/faculty/classes/${classId}`);
  revalidatePath("/faculty/classes");
  return {
    ok: true,
    message: `${student.full_name ?? email} added to the class.`,
  };
}

export async function removeStudentFromClass(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("faculty");

  const classId = String(formData.get("class_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  await ownedClass(supabase, user.id, classId);

  const { error } = await supabase
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("student_id", studentId);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "class_members", classId, {
    student: studentId,
  });

  revalidatePath(`/faculty/classes/${classId}`);
  revalidatePath("/faculty/classes");
  return { ok: true, message: "Student removed from the class." };
}

/* ------------------------------------------------------------------ *
 * Form-shaped wrappers
 *
 * A plain <form> hands the action a FormData; these three actions take a bare
 * id because the client panel calls them directly. The wrappers keep both
 * callers honest without duplicating the work.
 * ------------------------------------------------------------------ */

export async function toggleNoticePinForm(formData: FormData) {
  return toggleNoticePin(String(formData.get("notice_id") ?? ""));
}

export async function deleteNoticeForm(formData: FormData) {
  return deleteNotice(String(formData.get("notice_id") ?? ""));
}

/** Form-shaped wrapper for correcting a mark from the session review page. */
export async function markStudentForm(formData: FormData) {
  const status = String(formData.get("status") ?? "");
  if (!["present", "late", "absent", "excused"].includes(status)) {
    return { ok: false, message: "Choose present, late, absent or excused." };
  }
  return markStudent({
    sessionId: String(formData.get("session_id") ?? ""),
    studentId: String(formData.get("student_id") ?? ""),
    status: status as "present" | "late" | "absent" | "excused",
  });
}

/* ------------------------------------------------------------------ *
 * Live session view
 * ------------------------------------------------------------------ */

export type SessionStudent = {
  id: string;
  full_name: string | null;
  email: string;
  student_no: string | null;
  /** null means the student has not marked anything for this session yet. */
  status: "present" | "late" | "absent" | "excused" | null;
  marked_at: string | null;
  /** Present when db/student-modules.sql has been run. */
  location_state: string | null;
  /** Review reasons recorded for this student in this session. */
  flags: string[];
};

export type SessionFlag = {
  student_id: string | null;
  flag_type: string;
  detail: Record<string, unknown> | null;
  created_at: string;
};

export type SessionSnapshot = {
  ok: boolean;
  message?: string;
  session?: {
    id: string;
    class_id: string;
    class_code: string;
    topic: string | null;
    status: string;
    code_expires_at: string | null;
    code_window_secs: number;
    checkin_closes_at: string | null;
  };
  students?: SessionStudent[];
  marked?: number;
  absent?: number;
  total?: number;
  /** Flag rows written when a code was reused, shared or used far away. */
  flags?: number;
  flagRows?: SessionFlag[];
};

/**
 * Everything the live attendance panel needs, in one request.
 *
 * The panel polls this while a session is open, so it stays a single round
 * trip: the roster, who has marked, who is still missing, and the flags that
 * suggest a code was passed around.
 */
export async function sessionSnapshot(
  sessionId: string,
): Promise<SessionSnapshot> {
  const { supabase, user } = await requireRole("faculty");
  const session = await ownedSession(supabase, user.id, sessionId);

  const [{ data: members }, { data: marked }, flagResult] = await Promise.all([
    supabase
      .from("class_members")
      .select("student_id, profiles(id, full_name, email, student_no)")
      .eq("class_id", session.class_id),
    supabase.from("attendance").select("*").eq("session_id", sessionId),
    supabase
      .from("attendance_flags")
      .select("student_id, flag_type, detail, created_at")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false }),
  ]);

  const flagsByStudent = new Map<string, string[]>();
  for (const row of (flagResult.data ?? []) as {
    student_id: string | null;
    flag_type: string;
  }[]) {
    if (!row.student_id) continue;
    const list = flagsByStudent.get(row.student_id) ?? [];
    if (!list.includes(row.flag_type)) list.push(row.flag_type);
    flagsByStudent.set(row.student_id, list);
  }

  const byStudent = new Map(
    ((marked ?? []) as Record<string, unknown>[]).map((row) => [
      row.student_id as string,
      row,
    ]),
  );

  const students: SessionStudent[] = (
    (members ?? []) as unknown as {
      student_id: string;
      profiles: {
        id: string;
        full_name: string | null;
        email: string;
        student_no: string | null;
      } | null;
    }[]
  )
    .map((row) => row.profiles)
    .filter(
      (
        row,
      ): row is {
        id: string;
        full_name: string | null;
        email: string;
        student_no: string | null;
      } => Boolean(row),
    )
    .map((profile) => {
      const mark = byStudent.get(profile.id);
      return {
        id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        student_no: profile.student_no,
        status: (mark?.status as SessionStudent["status"]) ?? null,
        marked_at: (mark?.marked_at as string | null) ?? null,
        location_state: (mark?.location_state as string | null) ?? null,
        flags: flagsByStudent.get(profile.id) ?? [],
      };
    })
    .sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));

  const markedCount = students.filter(
    (student) =>
      student.status === "present" ||
      student.status === "late" ||
      student.status === "excused",
  ).length;

  const flagRows: SessionFlag[] = (
    (flagResult.data ?? []) as Record<string, unknown>[]
  ).map((row) => ({
    student_id: (row.student_id as string | null) ?? null,
    flag_type: row.flag_type as string,
    detail: (row.detail as Record<string, unknown> | null) ?? null,
    created_at: row.created_at as string,
  }));

  // Count students, not rows: one student can be flagged for both location
  // and a face mismatch, and that is still one person to review.
  const flags = flagsByStudent.size;

  return {
    ok: true,
    session: {
      id: session.id,
      class_id: session.class_id,
      class_code: session.class_code,
      topic: session.topic,
      status: session.status,
      code_expires_at: session.code_expires_at,
      code_window_secs: session.code_window_secs ?? 30,
      checkin_closes_at: session.checkin_closes_at,
    },
    students,
    marked: markedCount,
    absent: students.filter((student) => student.status === "absent").length,
    total: students.length,
    flags,
    flagRows,
  };
}
