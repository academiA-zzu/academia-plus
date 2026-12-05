import type { ScheduleRow } from "@/lib/student";

/**
 * Official Zhengzhou University data supplied by NK:
 * - 2024 Software Engineering timetable, Autumn 2026 (weeks 1–17)
 * - School of International Education academic calendar, 7 Sep 2026 – 15 Jan 2027
 *
 * These are used as the ZZU fallback until the same rows are inserted into
 * Supabase. Nothing here is guessed: it is read from the provided documents.
 */
export const ZZU_UNIVERSITY = "Zhengzhou University";
export const SEMESTER_START = new Date("2026-09-07T00:00:00");
export const SEMESTER_END = new Date("2027-01-15T23:59:59");

export function semesterWeek(date: Date) {
  const ms = date.getTime() - SEMESTER_START.getTime();
  return Math.floor(ms / (7 * 24 * 60 * 60 * 1000)) + 1;
}

function row(
  id: string,
  code: string,
  name: string,
  weekday: number,
  start: string,
  end: string,
  room: string,
  weeks: [number, number][],
): ScheduleRow {
  return {
    id,
    class_id: id,
    weekday,
    start_time: start,
    end_time: end,
    room,
    building_id: null,
    weeks,
    classes: { code, name },
  };
}

export const zzuSchedule: ScheduleRow[] = [
  row(
    "zzu-ada",
    "ADA",
    "Algorithm Design and Analysis",
    1,
    "08:00",
    "09:40",
    "North 4-402",
    [[6, 13]],
  ),
  row(
    "zzu-ada-tue",
    "ADA",
    "Algorithm Design and Analysis",
    2,
    "08:00",
    "09:40",
    "North 1-401",
    [[6, 13]],
  ),
  row(
    "zzu-embedded-1",
    "ES",
    "Introduction to Embedded Systems",
    1,
    "16:00",
    "17:40",
    "South 3-107",
    [
      [1, 4],
      [6, 9],
    ],
  ),
  row(
    "zzu-mobile-1",
    "MP",
    "Mobile Programming",
    2,
    "16:00",
    "17:40",
    "South 3-207",
    [
      [1, 4],
      [6, 9],
    ],
  ),
  row(
    "zzu-spm",
    "SPM",
    "Software Project Management",
    2,
    "16:00",
    "17:40",
    "North 4-302",
    [[6, 13]],
  ),
  row(
    "zzu-mobile-wed",
    "MP",
    "Mobile Programming",
    3,
    "14:00",
    "15:40",
    "Middle Building 2313",
    [
      [3, 4],
      [6, 15],
    ],
  ),
  row(
    "zzu-sre-tue",
    "SRE",
    "Software Requirements Engineering",
    2,
    "14:00",
    "15:40",
    "South 2-305",
    [
      [1, 4],
      [6, 17],
    ],
  ),
  row(
    "zzu-sre-thu",
    "SRE",
    "Software Requirements Engineering",
    4,
    "14:00",
    "15:40",
    "South 3-106",
    [[1, 15]],
  ),
  row(
    "zzu-embedded-night",
    "ES",
    "Introduction to Embedded Systems",
    1,
    "19:00",
    "20:40",
    "Middle Building 3405",
    [
      [3, 4],
      [6, 15],
    ],
  ),
  row(
    "zzu-spm-lab",
    "SPM Lab",
    "Software Project Management Experiments",
    6,
    "08:00",
    "09:40",
    "Lab 2313",
    [[6, 17]],
  ),
  row(
    "zzu-ada-lab",
    "ADA Lab",
    "Experiments for Design and Analysis of Algorithms",
    6,
    "10:10",
    "11:50",
    "Lab 2313",
    [[6, 17]],
  ),
];

// SRE on Thursday is teaching weeks 1–15, odd weeks only.
zzuSchedule.forEach((r) => {
  if (r.id === "zzu-sre-thu") r.oddWeeksOnly = true;
});

export type CalendarEvent = {
  title: string;
  kind: "semester" | "holiday" | "exam" | "other";
  starts_on: string;
  ends_on: string | null;
};

export const zzuCalendar: CalendarEvent[] = [
  {
    title: "Current students return for registration",
    kind: "other",
    starts_on: "2026-09-05",
    ends_on: "2026-09-06",
  },
  {
    title: "Autumn semester: classes begin",
    kind: "semester",
    starts_on: "2026-09-07",
    ends_on: "2027-01-15",
  },
  {
    title: "New postgraduate students start classes",
    kind: "other",
    starts_on: "2026-09-14",
    ends_on: null,
  },
  {
    title: "Opening Ceremony for new students",
    kind: "other",
    starts_on: "2026-09-19",
    ends_on: null,
  },
  {
    title: "Pre-degree students start classes",
    kind: "other",
    starts_on: "2026-09-21",
    ends_on: null,
  },
  {
    title: "Mid-Autumn Festival",
    kind: "holiday",
    starts_on: "2026-09-25",
    ends_on: "2026-09-27",
  },
  {
    title: "New undergraduate students start classes",
    kind: "other",
    starts_on: "2026-09-28",
    ends_on: null,
  },
  {
    title: "National Day holiday",
    kind: "holiday",
    starts_on: "2026-10-01",
    ends_on: "2026-10-07",
  },
  {
    title: "National Fire Safety Awareness Day",
    kind: "other",
    starts_on: "2026-11-09",
    ends_on: null,
  },
  {
    title: "Degree Evaluation Committee Meeting",
    kind: "other",
    starts_on: "2026-12-14",
    ends_on: null,
  },
  {
    title: "New Year welcoming activities",
    kind: "other",
    starts_on: "2026-12-31",
    ends_on: null,
  },
  {
    title: "New Year's Day holiday",
    kind: "holiday",
    starts_on: "2027-01-01",
    ends_on: "2027-01-03",
  },
  {
    title: "Review and examinations (weeks 18–19)",
    kind: "exam",
    starts_on: "2027-01-04",
    ends_on: "2027-01-15",
  },
  {
    title: "Winter vacation",
    kind: "holiday",
    starts_on: "2027-01-18",
    ends_on: "2027-02-21",
  },
];

// Main campus, from OpenStreetMap way 738060348 (Zhengzhou University).
export const ZZU_MAP_CENTER: [number, number] = [34.81857, 113.52927];

/**
 * Campus places for Zhengzhou University's main campus.
 *
 * Two kinds of entry, deliberately kept apart:
 *
 * - Teaching buildings are named exactly as the official 2026 timetable names
 *   them in its room column ("North 4-302", "Middle Building 2313", "South
 *   2-305"), so those English names are not a translation guess.
 * - Landmarks come from the satellite screenshot NK supplied (AMap), which
 *   carries both English and Chinese names. Only the Central Gymnasium has a
 *   published coordinate: Chinese Wikipedia lists it at 34.8202 N, 113.5258 E
 *   (WGS-84), which is the same datum OpenStreetMap uses.
 *
 * Everything else keeps lat/lng null until NK taps the position in the map's
 * "Confirm position" tool. A name without a verified point is listed in the
 * directory and never pinned on a guessed location. Note that AMap's own
 * coordinates are GCJ-02 and cannot be dropped onto OSM tiles unconverted.
 */
export type CampusDirectoryEntry = {
  name: string;
  nameZh?: string;
  rooms: string[];
  kind: "teaching" | "sports" | "facility" | "garden" | "square" | "admin";
  lat: number | null;
  lng: number | null;
  /** Where the entry came from, so a reader can check it. */
  source: string;
};

export const zzuCampusPlaces: CampusDirectoryEntry[] = [
  {
    name: "North Building",
    rooms: ["North 1-401", "North 4-302", "North 4-402"],
    kind: "teaching",
    lat: null,
    lng: null,
    source: "Official 2026 timetable room labels",
  },
  {
    name: "Middle Building",
    rooms: ["Middle Building 2313", "Middle Building 3405"],
    kind: "teaching",
    lat: null,
    lng: null,
    source: "Official 2026 timetable room labels",
  },
  {
    name: "South Building",
    rooms: ["South 2-305", "South 3-106", "South 3-107", "South 3-207"],
    kind: "teaching",
    lat: null,
    lng: null,
    source: "Official 2026 timetable room labels",
  },
  {
    name: "Central Gymnasium",
    nameZh: "中心体育馆",
    rooms: [],
    kind: "sports",
    lat: 34.8202,
    lng: 113.5258,
    source: "Chinese Wikipedia, 郑州大学中心体育馆 (WGS-84)",
  },
  {
    name: "Songyuan Restaurant",
    nameZh: "松园餐厅",
    rooms: [],
    kind: "facility",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
  {
    name: "Songyuan Bathroom",
    nameZh: "松园浴室",
    rooms: [],
    kind: "facility",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
  {
    name: "Houshan",
    nameZh: "厚山",
    rooms: [],
    kind: "garden",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
  {
    name: "Heyuan Garden",
    nameZh: "荷园",
    rooms: [],
    kind: "garden",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
  {
    name: "Comprehensive Management Center",
    nameZh: "郑州大学综合管理中心",
    rooms: [],
    kind: "admin",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
  {
    name: "Wuxing Square",
    nameZh: "五星广场",
    rooms: [],
    kind: "square",
    lat: null,
    lng: null,
    source: "NK's AMap campus screenshot",
  },
];

export type CoursePlanEntry = {
  name: string;
  credit: number;
  /** "taking" = enrolled this semester; "pending" = required, not yet taken. */
  status: "taking" | "pending";
};

/**
 * Programme requirements for Software Engineering, transcribed from the
 * department's own course checklist supplied by NK. The credit figures are
 * the department's: they add up to the 41 required credits shown on that page
 * (2 of them currently in progress). Semesters are deliberately absent — the
 * export does not contain them, so they are not invented.
 */
export const zzuCoursePlan = {
  university: ZZU_UNIVERSITY,
  programme: "Software Engineering",
  requiredCredits: 41,
  passedCredits: 0,
  takingCredits: 2,
  courses: [
    { name: "High-Performance Computing", credit: 3, status: "pending" },
    { name: "Software Project Management", credit: 2, status: "pending" },
    { name: "Software Documentation", credit: 2, status: "pending" },
    { name: "Computer Networks", credit: 5, status: "pending" },
    { name: "Algorithm Design and Analysis", credit: 2, status: "pending" },
    {
      name: "Introduction to Artificial Intelligence",
      credit: 2,
      status: "pending",
    },
    { name: "Mobile Programming", credit: 2, status: "taking" },
    { name: "Network Security", credit: 2, status: "pending" },
    { name: "Software Development", credit: 2, status: "pending" },
    { name: "Python Programming", credit: 2, status: "pending" },
    { name: "Graduation Project", credit: 16, status: "pending" },
    {
      name: "Experiments for Design and Analysis of Algorithms",
      credit: 1,
      status: "pending",
    },
  ] satisfies CoursePlanEntry[],
};
