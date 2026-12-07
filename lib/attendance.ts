/**
 * Server-side attendance data layer (FA-1).
 *
 * Every function takes the caller's own Supabase client, so Row Level Security
 * is still in force. Nothing here accepts a class id from the browser without
 * the page or action first proving the caller may touch it.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ATTENDANCE_THRESHOLD,
  countsAsAttended,
  percentage,
} from "@/lib/attendance-core";

export type ClassAttendanceRow = {
  class_id: string;
  student_id: string;
  full_name: string | null;
  email: string | null;
  student_no: string | null;
  sessions_held: number;
  sessions_attended: number;
  percentage: number | null;
  below_threshold: boolean;
};

export type SessionAttendanceRow = {
  student_id: string;
  full_name: string | null;
  email: string;
  student_no: string | null;
  status: "present" | "late" | "absent" | "excused" | null;
  method: string | null;
  marked_at: string | null;
  marked_by: string | null;
  note: string | null;
  device_hash: string | null;
  ip_address: string | null;
  location_state: string | null;
  distance_metres: number | null;
};

/**
 * One row per student on the class roster, with the percentage the database
 * view already computed. A student with no closed session keeps `null`, not 0.
 */
export async function getClassAttendance(
  supabase: SupabaseClient,
  classId: string,
): Promise<ClassAttendanceRow[]> {
  const { data: members } = await supabase
    .from("class_members")
    .select("student_id, profiles(id, full_name, email, student_no)")
    .eq("class_id", classId);

  const students = (members ?? [])
    .map(
      (row) =>
        (row.profiles as unknown as {
          id: string;
          full_name: string | null;
          email: string | null;
          student_no: string | null;
        } | null) ?? null,
    )
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  if (students.length === 0) return [];

  const { data: stats } = await supabase
    .from("attendance_stats")
    .select(
      "class_id, student_id, sessions_held, sessions_attended, percentage, below_threshold",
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
      const held = Number(stat?.sessions_held ?? 0);
      const attended = Number(stat?.sessions_attended ?? 0);
      const value =
        stat?.percentage === null || stat?.percentage === undefined
          ? percentage(attended, held)
          : Number(stat.percentage);
      return {
        class_id: classId,
        student_id: student.id,
        full_name: student.full_name,
        email: student.email,
        student_no: student.student_no,
        sessions_held: held,
        sessions_attended: attended,
        percentage: value,
        below_threshold: value !== null && value < ATTENDANCE_THRESHOLD,
      } satisfies ClassAttendanceRow;
    })
    .sort((a, b) =>
      (a.full_name ?? "").localeCompare(b.full_name ?? ""),
    );
}

/**
 * Every student below the 75 % line across a set of classes, worst first.
 * This is the query the at-risk view and the faculty landing page both need.
 */
export async function getStudentsBelowThreshold(
  supabase: SupabaseClient,
  classIds: string[],
) {
  if (classIds.length === 0) return [];

  const { data } = await supabase
    .from("attendance_stats")
    .select(
      "class_id, student_id, sessions_held, sessions_attended, percentage, below_threshold",
    )
    .in("class_id", classIds)
    .eq("below_threshold", true);

  const rows = (data ?? []) as {
    class_id: string;
    student_id: string;
    sessions_held: number;
    sessions_attended: number;
    percentage: number | null;
  }[];

  if (rows.length === 0) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email, student_no")
    .in(
      "id",
      rows.map((row) => row.student_id),
    );

  const byId = new Map(
    (profiles ?? []).map((profile) => [profile.id as string, profile]),
  );

  return rows
    .map((row) => ({
      ...row,
      full_name:
        (byId.get(row.student_id)?.full_name as string | null) ?? null,
      email: (byId.get(row.student_id)?.email as string | null) ?? null,
      student_no:
        (byId.get(row.student_id)?.student_no as string | null) ?? null,
    }))
    .sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0));
}

/**
 * The roster of one session with each student's mark. A teacher correction
 * reads this, then writes through the audited `markStudent` action.
 */
export async function getSessionAttendance(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<{
  session: {
    id: string;
    class_id: string;
    topic: string | null;
    session_date: string;
    status: string;
    starts_at: string | null;
    ends_at: string | null;
    checkin_closes_at: string | null;
  } | null;
  rows: SessionAttendanceRow[];
}> {
  const { data: session } = await supabase
    .from("sessions")
    .select(
      "id, class_id, topic, session_date, status, starts_at, ends_at, checkin_closes_at",
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) return { session: null, rows: [] };

  const [{ data: members }, { data: marks }] = await Promise.all([
    supabase
      .from("class_members")
      .select("student_id, profiles(id, full_name, email, student_no)")
      .eq("class_id", session.class_id as string),
    supabase.from("attendance").select("*").eq("session_id", sessionId),
  ]);

  const markByStudent = new Map(
    ((marks ?? []) as Record<string, unknown>[]).map((row) => [
      row.student_id as string,
      row,
    ]),
  );

  const rows = (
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
    .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile))
    .map((profile) => {
      const mark = markByStudent.get(profile.id);
      return {
        student_id: profile.id,
        full_name: profile.full_name,
        email: profile.email,
        student_no: profile.student_no,
        status:
          (mark?.status as SessionAttendanceRow["status"] | undefined) ?? null,
        method: (mark?.method as string | null) ?? null,
        marked_at: (mark?.marked_at as string | null) ?? null,
        marked_by: (mark?.marked_by as string | null) ?? null,
        note: (mark?.note as string | null) ?? null,
        device_hash: (mark?.device_hash as string | null) ?? null,
        ip_address: (mark?.ip_address as string | null) ?? null,
        location_state: (mark?.location_state as string | null) ?? null,
        distance_metres: (mark?.distance_metres as number | null) ?? null,
      } satisfies SessionAttendanceRow;
    });

  return {
    session: {
      id: session.id as string,
      class_id: session.class_id as string,
      topic: (session.topic as string | null) ?? null,
      session_date: session.session_date as string,
      status: session.status as string,
      starts_at: (session.starts_at as string | null) ?? null,
      ends_at: (session.ends_at as string | null) ?? null,
      checkin_closes_at:
        (session.checkin_closes_at as string | null) ?? null,
    },
    rows,
  };
}

/** Simple aggregate used by the session review screen. */
export function summarise(rows: SessionAttendanceRow[]) {
  const present = rows.filter((row) =>
    countsAsAttended(row.status),
  ).length;
  return {
    total: rows.length,
    present,
    absent: rows.filter((row) => row.status === "absent").length,
    excused: rows.filter((row) => row.status === "excused").length,
    unmarked: rows.filter((row) => row.status === null).length,
  };
}
