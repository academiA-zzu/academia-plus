export type ScheduleRow = {
  id: string;
  class_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  room: string | null;
  building_id: string | null;
  classes?: { code: string; name: string } | null;
  /** Teaching weeks from the official timetable, e.g. [[6, 13]]. */
  weeks?: [number, number][];
  oddWeeksOnly?: boolean;
};

export type TimedClass = ScheduleRow & {
  start: Date;
  end: Date;
};

export const CHINA_TZ = "Asia/Shanghai";

/** Civil date and clock in Zhengzhou, read from any real instant. */
export function chinaParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CHINA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour") % 24,
    minute: get("minute"),
    second: get("second"),
  };
}

/**
 * A Date whose *local* fields mirror the Zhengzhou wall clock. Use it only for
 * display reads (getHours, getDate); never feed it back into chinaParts, which
 * would shift it by eight hours a second time.
 */
export function chinaNow(from = new Date()) {
  const p = chinaParts(from);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

export function formatChina(
  date: Date | string,
  options: Intl.DateTimeFormatOptions = {},
) {
  return new Date(date).toLocaleString("en-GB", {
    timeZone: CHINA_TZ,
    ...options,
  });
}

const pad = (value: number) => String(value).padStart(2, "0");

function atTime(year: number, month: number, day: number, time: string) {
  // Timetable times are China Standard Time (UTC+8), never the server's zone.
  return new Date(`${year}-${pad(month)}-${pad(day)}T${time}+08:00`);
}

export function semesterWeek(date: Date) {
  const p = chinaParts(date);
  const day = Date.UTC(p.year, p.month - 1, p.day);
  const start = Date.UTC(2026, 8, 7); // 7 September 2026, China time
  return Math.floor((day - start) / (7 * 24 * 60 * 60 * 1000)) + 1;
}

/** Is this routine row taught in the given week? */
export function runsInWeek(row: ScheduleRow, week: number) {
  if (row.weeks && !row.weeks.some(([from, to]) => week >= from && week <= to))
    return false;
  if (row.oddWeeksOnly && week % 2 === 0) return false;
  return true;
}

/** The whole current teaching week, not just the next seven days. */
export function weekClasses(rows: ScheduleRow[], date = new Date()) {
  const week = semesterWeek(date);
  return rows
    .filter((row) => runsInWeek(row, week))
    .sort(
      (a, b) =>
        a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
    );
}

/** Today's classes as real timestamps, so a live/next state can be derived. */
export function todayClasses(rows: ScheduleRow[], date = new Date()) {
  const p = chinaParts(date);
  const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();

  return weekClasses(rows, date)
    .filter((row) => row.weekday === weekday)
    .map((row) => ({
      ...row,
      start: atTime(p.year, p.month, p.day, row.start_time),
      end: atTime(p.year, p.month, p.day, row.end_time),
    }));
}

/**
 * Turns the weekly routine into real upcoming classes. The next eight days
 * are enough for "next class" and for the 30-minute reminder, and it keeps
 * the routine table small: one row per weekday, not one row per date.
 */
export function upcomingClasses(
  rows: ScheduleRow[],
  now = new Date(),
): TimedClass[] {
  const out: TimedClass[] = [];
  const base = chinaParts(now);

  for (let offset = 0; offset < 8; offset += 1) {
    // Build the civil date in UTC, so the server's own zone never leaks in.
    const civil = new Date(
      Date.UTC(base.year, base.month - 1, base.day + offset),
    );
    const year = civil.getUTCFullYear();
    const month = civil.getUTCMonth() + 1;
    const day = civil.getUTCDate();
    const weekday = civil.getUTCDay();
    const week = semesterWeek(
      new Date(now.getTime() + offset * 24 * 60 * 60 * 1000),
    );

    for (const row of rows) {
      if (row.weekday !== weekday) continue;
      if (!runsInWeek(row, week)) continue;

      const start = atTime(year, month, day, row.start_time);
      const end = atTime(year, month, day, row.end_time);
      if (end.getTime() < now.getTime() - 60 * 60 * 1000) continue;
      out.push({ ...row, start, end });
    }
  }

  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function nextClass(rows: ScheduleRow[], now = new Date()) {
  const list = upcomingClasses(rows, now);
  const live = list.find((c) => c.start <= now && c.end >= now);
  if (live) return { ...live, live: true };
  const future = list.find((c) => c.start > now);
  return future ? { ...future, live: false } : null;
}

/** Haversine distance in metres, for the classroom geofence. */
export function distanceMetres(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
) {
  const R = 6371000;
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
