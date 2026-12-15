/**
 * Attendance rules with no database and no framework attached.
 *
 * The schema view `attendance_stats` is the source of truth in production, but
 * the same arithmetic has to exist in one place the server actions, the UI and
 * the tests can all call. Keeping it pure means a test can prove the boundary
 * cases (0 %, 100 %, exactly 75 %, a late arrival, an excused absence) without a
 * Supabase connection.
 */

/** A student below this percentage is flagged for a conversation, never punished. */
export const ATTENDANCE_THRESHOLD = 75;

/** How long one code lives before the teacher's screen replaces it. */
export const CODE_ROTATION_SECONDS = 30;

/** The whole check-in window: after this, the code is worthless even if shown. */
export const CHECKIN_WINDOW_SECONDS = 120;

export type AttendanceStatus = "present" | "late" | "absent" | "excused";

/** Present and late both count towards attendance. Absent and excused do not. */
export function countsAsAttended(status: string | null | undefined) {
  return status === "present" || status === "late";
}

/** Rounded to two decimals, matching the numeric column in the database view. */
export function round2(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * attended ÷ held, as a percentage. `null` means "no session has been held",
 * which is different from 0 %: a new class must not look like a failing class.
 */
export function percentage(attended: number, held: number): number | null {
  if (!Number.isFinite(attended) || !Number.isFinite(held) || held <= 0) {
    return null;
  }
  const safeAttended = Math.max(0, Math.min(attended, held));
  return round2((100 * safeAttended) / held);
}

/**
 * The boundary is strict: exactly 75 % is not below 75 %. The seed data keeps
 * a student on 75.00 % on purpose so this rule is visible in the demo.
 */
export function isBelowThreshold(attended: number, held: number) {
  const value = percentage(attended, held);
  return value !== null && value < ATTENDANCE_THRESHOLD;
}

/**
 * How many future sessions in a row must be attended to reach 75 %.
 * (attended + n) / (held + n) >= 0.75  ->  n >= (0.75 held - attended) / 0.25
 */
export function sessionsToRecover(attended: number, held: number) {
  if (held <= 0 || attended >= 0.75 * held) return 0;
  return Math.max(1, Math.ceil((0.75 * held - attended) / 0.25));
}

/**
 * How many more sessions may be missed before the student drops below 75 %,
 * assuming every future session is otherwise attended. Zero means "none": a
 * student already below the line has no free absence left.
 */
export function absencesAllowed(attended: number, held: number) {
  if (!Number.isFinite(attended) || !Number.isFinite(held) || held <= 0) {
    return 0;
  }
  if (isBelowThreshold(attended, held)) return 0;
  return Math.max(0, Math.floor(attended / 0.75 - held));
}

/** The instant a session stops accepting student codes, in ISO form. */
export function checkinClosesAt(
  startsAt: string | Date,
  windowSeconds = CHECKIN_WINDOW_SECONDS,
) {
  const start = startsAt instanceof Date ? startsAt : new Date(startsAt);
  if (Number.isNaN(start.getTime())) return null;
  return new Date(start.getTime() + windowSeconds * 1000).toISOString();
}

export type SessionTiming = {
  starts_at?: string | null;
  created_at?: string | null;
  checkin_closes_at?: string | null;
};

/**
 * Is the check-in window still open? Prefer the explicit database column; fall
 * back to starts_at and finally created_at so an older database (where the
 * migration has not run yet) behaves sensibly instead of failing open.
 */
export function isCheckinWindowOpen(
  session: SessionTiming,
  now: Date = new Date(),
) {
  const deadline =
    session.checkin_closes_at ??
    (session.starts_at
      ? checkinClosesAt(session.starts_at)
      : session.created_at
        ? checkinClosesAt(session.created_at)
        : null);

  if (!deadline) return true;
  return new Date(deadline).getTime() > now.getTime();
}

/** A code is valid only while its own 30-second expiry has not passed. */
export function isCodeCurrent(
  expiresAt: string | null | undefined,
  now: Date = new Date(),
) {
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() > now.getTime();
}

/** Milliseconds left in a window, never negative. */
export function millisLeft(
  deadline: string | null | undefined,
  now: Date = new Date(),
) {
  if (!deadline) return 0;
  const value = new Date(deadline).getTime() - now.getTime();
  return Number.isNaN(value) ? 0 : Math.max(0, value);
}
