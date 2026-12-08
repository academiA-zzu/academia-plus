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

/** "completed" = a earlier semester, "taking" = this semester, else pending. */
export type CoursePlanStatus = "completed" | "taking" | "pending";

export type CoursePlanEntry = {
  code: string;
  name: string;
  credit: number;
  semester: number;
  school: string;
  status: CoursePlanStatus;
};

export type CoursePlanCourse = Omit<CoursePlanEntry, "status">;

export function planStatus(
  semester: number,
  currentSemester: number | null,
): CoursePlanStatus {
  if (currentSemester === null) return "pending";
  if (semester < currentSemester) return "completed";
  return semester === currentSemester ? "taking" : "pending";
}

const SCHOOL_IE = "School of Information Engineering";
const SCHOOL_INTL = "School of International Education";

function course(
  code: string,
  name: string,
  credit: number,
  semester: number,
  school = SCHOOL_IE,
): CoursePlanCourse {
  return { code, name, credit, semester, school };
}

/**
 * Software Engineering programme (2021), School of International Education,
 * Zhengzhou University — transcribed from the programme table NK supplied on
 * 7 Dec 2026. Course codes, credits, suggested semester and the teaching
 * school all come from that table, with two exceptions he dictated himself:
 *
 * - Algorithm Design and Analysis and Software Project Management are taken
 *   in semester 5, 2 credits each. They are not printed on that table, so they
 *   carry the short codes this app already uses for them (ADA, SPM), not an
 *   invented university code.
 * - "Dispersive Mathematics" in the table is Discrete Mathematics.
 *
 * Semester 5 is the current one: NK confirmed semesters 1–4 are finished and
 * Autumn 2026 is his fifth semester. No marks or grades are stored anywhere —
 * a finished semester means the courses were taken, not that a score exists.
 */
export const zzuCoursePlan = {
  university: ZZU_UNIVERSITY,
  programme: "Software Engineering",
  department: "Software Engineering",
  currentSemester: 5,
  courses: [
    // Semester 1
    course(
      "211005",
      "Linear Algebra",
      3,
      1,
      "School of Mathematics and Statistics",
    ),
    course("242060", "Computer Technology Foundations", 2.5, 1),
    course("243303", "C Programming", 4, 1),
    course("801006", "Comprehensive Chinese of HSK-2", 6, 1, SCHOOL_INTL),
    course("801011", "Overview of China (I)", 2, 1, SCHOOL_INTL),
    // Semester 2
    course("211016", "Calculus A (I)", 5, 2, SCHOOL_INTL),
    course(
      "221001",
      "College Physics A (I)",
      4,
      2,
      "School of Physical and Microelectronics",
    ),
    course("242008", "Data Structure", 5, 2),
    course("242041", "Discrete Mathematics", 4, 2),
    course("801003", "Comprehensive Chinese of HSK-3", 6, 2, SCHOOL_INTL),
    course("801012", "Overview of China (II)", 2, 2, SCHOOL_INTL),
    // Semester 3
    course(
      "211007",
      "Probability Theory and Mathematical Statistics",
      3,
      3,
      SCHOOL_INTL,
    ),
    course("211017", "Calculus A (II)", 5, 3, SCHOOL_INTL),
    course(
      "221002",
      "College Physics A (II)",
      3,
      3,
      "School of Physical and Microelectronics",
    ),
    course(
      "225042",
      "College Physical Experiment A (I)",
      1.5,
      3,
      "Physics Experiment Centre",
    ),
    course("242003", "Computer Organization and Architecture", 5, 3),
    course("244117", "Principles of Database System", 3, 3),
    course("244120", "Object-Oriented Principle and Language (Java)", 3.5, 3),
    course(
      "801004",
      "Comprehensive Chinese of HSK-4 (First Volume)",
      6,
      3,
      SCHOOL_INTL,
    ),
    // Semester 4
    course(
      "225043",
      "College Physical Experiment A (II)",
      1.5,
      4,
      "Physics Experiment Centre",
    ),
    course("242007", "Operating System", 4, 4),
    course("242310", "Introduction to Software Engineering", 2, 4),
    course("244142", "Object-Oriented Techniques", 2, 4),
    course(
      "801005",
      "Comprehensive Chinese of HSK-4 (Second Volume)",
      6,
      4,
      SCHOOL_INTL,
    ),
    // Semester 5 — the current semester
    course("243047", "Software Requirements Engineering", 3, 5),
    course("244066", "Introduction to Embedded Systems", 2, 5),
    course("244115", "Mobile Programming", 2, 5),
    course("ADA", "Algorithm Design and Analysis", 2, 5),
    course("SPM", "Software Project Management", 2, 5),
    // Semester 6
    course("243311", "Computer Networks", 5, 6),
    course("244023", "Introduction to Artificial Intelligence", 2, 6),
    course("244134", "Software Development Techniques", 2, 6),
    // Semester 7
    course("243097", "Software Document Discipline and Standard", 2, 7),
    course("244127", "Network Security", 2, 7),
    course("244160", "Python Programming Technology", 2, 7),
    // Semester 8
    course("245004", "Graduation Project", 10, 8),
  ] satisfies CoursePlanCourse[],
};

export function coursePlanCredits(courses: { credit: number }[]) {
  return Math.round(courses.reduce((sum, c) => sum + c.credit, 0) * 10) / 10;
}

/** The same plan with each course's status for the current semester. */
export const zzuPlanCourses: CoursePlanEntry[] = zzuCoursePlan.courses.map(
  (course) => ({
    ...course,
    status: planStatus(course.semester, zzuCoursePlan.currentSemester),
  }),
);

export const zzuRequiredCredits = coursePlanCredits(zzuPlanCourses);
export const zzuPassedCredits = coursePlanCredits(
  zzuPlanCourses.filter((c) => c.status === "completed"),
);
export const zzuTakingCredits = coursePlanCredits(
  zzuPlanCourses.filter((c) => c.status === "taking"),
);
