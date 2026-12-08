import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Attendance after approved leave is taken into account.
 *
 * attendance_stats counts every closed session as held, so a student in
 * hospital is marked "missed" for a day the university already excused. The
 * view cannot be changed from the app, so the adjustment is computed here from
 * the same rows: a closed session inside an approved leave range is excused,
 * and excused sessions leave the denominator instead of the student's record.
 *
 * Nothing is written back. The raw view stays the source for held and attended;
 * this only removes sessions the university has already forgiven.
 */
export type AdjustedStat = {
  classId: string;
  /** Closed sessions in the class. */
  held: number;
  /** Present or late. */
  attended: number;
  /** Closed sessions covered by an approved leave request. */
  excused: number;
  /** held - excused: the sessions the student is actually judged on. */
  countedHeld: number;
  /** countedHeld - attended, never negative. */
  missed: number;
  /** attended / countedHeld, or null when nothing counts yet. */
  percentage: number | null;
  below: boolean;
};

export const ATTENDANCE_THRESHOLD = 75;

export function adjustStat(
  classId: string,
  held: number,
  attended: number,
  excused: number,
): AdjustedStat {
  const countedHeld = Math.max(0, held - excused);
  const missed = Math.max(0, countedHeld - attended);
  const percentage =
    countedHeld === 0
      ? null
      : Math.round((10000 * attended) / countedHeld) / 100;

  return {
    classId,
    held,
    attended,
    excused,
    countedHeld,
    missed,
    percentage,
    below: countedHeld > 0 && (percentage ?? 0) < ATTENDANCE_THRESHOLD,
  };
}

export async function getAdjustedStats(
  supabase: SupabaseClient,
  studentId: string,
): Promise<AdjustedStat[]> {
  const [{ data: stats }, { data: leaves }, { data: sessions }] =
    await Promise.all([
      supabase
        .from("attendance_stats")
        .select("class_id, sessions_held, sessions_attended")
        .eq("student_id", studentId),
      supabase
        .from("leave_requests")
        .select("class_id, from_date, to_date")
        .eq("student_id", studentId)
        .eq("status", "approved"),
      supabase
        .from("sessions")
        .select("id, class_id, session_date")
        .eq("status", "closed"),
    ]);

  const excusedByClass = new Map<string, number>();
  for (const session of sessions ?? []) {
    const covered = (leaves ?? []).some(
      (leave) =>
        leave.class_id === session.class_id &&
        leave.from_date <= session.session_date &&
        leave.to_date >= session.session_date,
    );
    if (covered) {
      excusedByClass.set(
        session.class_id as string,
        (excusedByClass.get(session.class_id as string) ?? 0) + 1,
      );
    }
  }

  return (stats ?? []).map((row) =>
    adjustStat(
      row.class_id as string,
      row.sessions_held ?? 0,
      row.sessions_attended ?? 0,
      excusedByClass.get(row.class_id as string) ?? 0,
    ),
  );
}

/** Combine several classes into one student-level figure. */
export function combineStats(rows: AdjustedStat[]): AdjustedStat {
  const held = rows.reduce((sum, r) => sum + r.held, 0);
  const attended = rows.reduce((sum, r) => sum + r.attended, 0);
  const excused = rows.reduce((sum, r) => sum + r.excused, 0);
  return adjustStat("all", held, attended, excused);
}

/**
 * "Attend the next N sessions to reach 75%."
 *
 * Solve (attended + n) / (countedHeld + n) >= 0.75, which is n >= 3*held - 4*a.
 * Returns 0 when the student is already above the threshold.
 */
export function sessionsToThreshold(stat: {
  attended: number;
  countedHeld: number;
}): number {
  const needed = 3 * stat.countedHeld - 4 * stat.attended;
  return Math.max(0, Math.ceil(needed));
}
