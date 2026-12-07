/**
 * Shared queries for the two staff consoles.
 *
 * Everything here is read through the caller's own Supabase client, so Row
 * Level Security still decides what comes back: a faculty member only ever
 * receives the classes they own, and an administrator only their university.
 * Nothing in this file trusts a value that came from the browser.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type ClassSummary = {
  id: string;
  code: string;
  name: string;
  department: string | null;
  semester: string | null;
  is_active: boolean;
  faculty_id: string | null;
  students: number;
  sessions: number;
  open_session: boolean;
  /** Resolved from the class row (newer databases) or its faculty. */
  university: string | null;
};

export type RosterStudent = {
  id: string;
  full_name: string | null;
  email: string;
  student_no: string | null;
  held: number;
  attended: number;
  percentage: number | null;
  below: boolean;
};

export type PendingLeave = {
  id: string;
  student_id: string;
  class_id: string | null;
  type: string;
  from_date: string;
  to_date: string;
  reason: string;
  status: string;
  review_note: string | null;
  created_at: string;
  student: {
    full_name: string | null;
    email: string;
    student_no: string | null;
  } | null;
  class_code: string | null;
};

export const ATTENDANCE_THRESHOLD = 75;
export const SESSION_CODE_SECONDS = 30;

export function percentage(attended: number, held: number) {
  if (held <= 0) return null;
  return Math.round((1000 * attended) / held) / 10;
}

/** How many more sessions in a row this student must attend to reach 75 %. */
export function sessionsToRecover(attended: number, held: number) {
  if (held <= 0) return 0;
  if (100 * attended >= ATTENDANCE_THRESHOLD * held) return 0;
  // (attended + n) / (held + n) >= 0.75  ->  n >= (0.75 held - attended) / 0.25
  const needed = (0.75 * held - attended) / 0.25;
  return Math.max(1, Math.ceil(needed));
}

/**
 * Best-effort audit trail.
 *
 * The table is append-only and the insert is allowed for any signed-in user,
 * but a missing table or a refused policy must never stop the real work the
 * teacher or administrator just asked for.
 */
export async function recordAudit(
  supabase: SupabaseClient,
  actorId: string,
  action: string,
  entity: string,
  entityId: string | null,
  detail: Record<string, unknown> = {},
) {
  try {
    await supabase.from("audit_log").insert({
      actor_id: actorId,
      action,
      entity,
      entity_id: entityId,
      after: detail,
    });
  } catch {
    // The action itself succeeded; the trail is a secondary record.
  }
}

function countBy<T extends string>(rows: { key: T }[]) {
  const map = new Map<T, number>();
  for (const row of rows) map.set(row.key, (map.get(row.key) ?? 0) + 1);
  return map;
}

/**
 * The classes a faculty member owns, with the three numbers the console needs
 * on every card: how many students, how many sessions held, and whether a
 * session is open right now.
 */
export async function getFacultyClasses(
  supabase: SupabaseClient,
  facultyId: string,
): Promise<ClassSummary[]> {
  const { data: rows } = await supabase
    .from("classes")
    .select("*")
    .eq("faculty_id", facultyId)
    .order("code");

  const classes = (rows ?? []) as Record<string, unknown>[];
  const ids = classes.map((row) => row.id as string);
  if (ids.length === 0) return [];

  const [{ data: members }, { data: sessions }] = await Promise.all([
    supabase.from("class_members").select("class_id").in("class_id", ids),
    supabase.from("sessions").select("class_id, status").in("class_id", ids),
  ]);

  const memberCount = countBy(
    (members ?? []).map((row) => ({ key: row.class_id as string })),
  );
  const sessionCount = countBy(
    (sessions ?? []).map((row) => ({ key: row.class_id as string })),
  );
  const openCount = countBy(
    (sessions ?? [])
      .filter((row) => row.status === "open")
      .map((row) => ({ key: row.class_id as string })),
  );

  return classes.map((row) => ({
    id: row.id as string,
    code: row.code as string,
    name: row.name as string,
    department: (row.department as string | null) ?? null,
    semester: (row.semester as string | null) ?? null,
    is_active: (row.is_active as boolean) ?? true,
    faculty_id: (row.faculty_id as string | null) ?? null,
    students: memberCount.get(row.id as string) ?? 0,
    sessions: sessionCount.get(row.id as string) ?? 0,
    open_session: (openCount.get(row.id as string) ?? 0) > 0,
    university: (row.university as string | null) ?? null,
  }));
}

/** Roster plus the attendance figure the schema's own view computes. */
export async function getRoster(
  supabase: SupabaseClient,
  classId: string,
): Promise<RosterStudent[]> {
  const { data: members } = await supabase
    .from("class_members")
    .select("student_id, profiles(id, full_name, email, student_no)")
    .eq("class_id", classId);

  const students = (members ?? [])
    .map((row) => row.profiles as unknown as RosterStudent | null)
    .filter((row): row is RosterStudent => Boolean(row));

  if (students.length === 0) return [];

  const { data: stats } = await supabase
    .from("attendance_stats")
    .select(
      "student_id, sessions_held, sessions_attended, percentage, below_threshold",
    )
    .eq("class_id", classId)
    .in(
      "student_id",
      students.map((student) => student.id),
    );

  const byStudent = new Map(
    (stats ?? []).map((row) => [row.student_id as string, row]),
  );

  return students
    .map((student) => {
      const stat = byStudent.get(student.id);
      const held = (stat?.sessions_held as number | null) ?? 0;
      const attended = (stat?.sessions_attended as number | null) ?? 0;
      return {
        ...student,
        held,
        attended,
        percentage:
          (stat?.percentage as number | null) ?? percentage(attended, held),
        below: (stat?.below_threshold as boolean | null) ?? false,
      };
    })
    .sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));
}

/** Leave requests waiting for this teacher's decision. */
export async function getLeaveQueue(
  supabase: SupabaseClient,
  facultyId: string,
  classIds: string[],
): Promise<PendingLeave[]> {
  const { data } = await supabase
    .from("leave_requests")
    .select(
      // Student, not reviewer: leave_requests has two foreign keys into
      // profiles, so the embed needs naming or PostgREST refuses it.
      "id, student_id, class_id, type, from_date, to_date, reason, status, review_note, created_at, profiles!leave_requests_student_id_fkey(full_name, email, student_no), classes(code)",
    )
    .order("created_at", { ascending: false });

  return ((data ?? []) as Record<string, unknown>[])
    .filter((row) => {
      const classId = row.class_id as string | null;
      if (!classId) return false;
      // The policy already limits rows to this teacher's classes; the explicit
      // filter keeps the intent readable and survives a policy change.
      return classIds.includes(classId) && row.status !== undefined;
    })
    .map((row) => ({
      id: row.id as string,
      student_id: row.student_id as string,
      class_id: (row.class_id as string | null) ?? null,
      type: row.type as string,
      from_date: row.from_date as string,
      to_date: row.to_date as string,
      reason: row.reason as string,
      status: row.status as string,
      review_note: (row.review_note as string | null) ?? null,
      created_at: row.created_at as string,
      student: (row.profiles as PendingLeave["student"] | null) ?? null,
      class_code:
        ((row.classes as { code?: string } | null)?.code as string) ?? null,
    }));
}

/** Today's civil date in Zhengzhou, the campus clock every screen uses. */
export function todayInChina() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** A date-only string (2026-12-05) rendered without a timezone shift. */
export function formatDay(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatStamp(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** Six digits, uniformly random, from the platform's own crypto source. */
export function newSessionCode() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return String(values[0] % 1_000_000).padStart(6, "0");
}
