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

/** The wall clock in Zhengzhou, regardless of where the server runs. */
export function chinaNow(from = new Date()) {
  return new Date(from.toLocaleString("en-US", { timeZone: CHINA_TZ }));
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

function atTime(day: Date, time: string) {
  // Timetable times are China Standard Time (UTC+8), never the server's zone.
  const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  return new Date(`${iso}T${time}+08:00`);
}

export function semesterWeek(date: Date) {
  const start = new Date("2026-09-07T00:00:00");
  return (
    Math.floor((date.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)) +
    1
  );
}

/**
 * Turns the weekly routine into real upcoming classes. The next seven days
 * are enough for "next class" and for the 30-minute reminder, and it keeps
 * the routine table small: one row per weekday, not one row per date.
 */
export function upcomingClasses(
  rows: ScheduleRow[],
  now = new Date(),
): TimedClass[] {
  const out: TimedClass[] = [];
  const wallNow = chinaNow(now);

  for (let offset = 0; offset < 8; offset += 1) {
    const day = new Date(wallNow);
    day.setDate(wallNow.getDate() + offset);

    for (const row of rows) {
      if (row.weekday !== day.getDay()) continue;
      if (row.weeks) {
        const week = semesterWeek(day);
        const inRange = row.weeks.some(
          ([from, to]) => week >= from && week <= to,
        );
        if (!inRange) continue;
        if (row.oddWeeksOnly && week % 2 === 0) continue;
      }
      const start = atTime(day, row.start_time);
      const end = atTime(day, row.end_time);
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
