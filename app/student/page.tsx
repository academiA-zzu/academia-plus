import Link from "next/link";
import { after } from "next/server";
import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { NavIcon, moduleIcon } from "@/components/module-icons";
import { EmaMark } from "@/components/EmaMark";
import { NextClassCountdown } from "@/components/NextClassCountdown";
import { AttendanceRing } from "@/components/AttendanceRing";
import { CheckMark, HeroArt } from "@/components/student-ui";
import { formatPercent } from "@/lib/percent";
import {
  chinaNow,
  nextClass,
  semesterWeek,
  todayClasses,
  type ScheduleRow,
} from "@/lib/student";
import {
  ZZU_UNIVERSITY,
  zzuCoursePlan,
  zzuRequiredCredits,
  zzuSchedule,
  zzuTakingCredits,
} from "@/lib/zzu-data";
import { syncStudentReminders } from "@/lib/reminders";
import {
  daysUntil,
  documentDate,
  getContact,
  getStudentDocuments,
  programmeLabel,
  kindLabel,
  maskIdentityNumber,
} from "@/lib/student-records";
import {
  expiringDocuments,
  notifyDocumentExpiries,
} from "@/lib/document-alerts";
import {
  combineStats,
  getAdjustedStats,
  sessionsToThreshold,
} from "@/lib/attendance-adjusted";
import { DocumentExpiryPopup } from "@/components/DocumentExpiryPopup";
import { getLocale } from "@/lib/locale";
import { dateLocale, translate } from "@/lib/i18n";

const moduleGroups = [
  {
    title: "Study",
    items: [
      {
        href: "/student/routine",
        title: "Routine",
        line: "The week, room by room",
      },
      {
        href: "/student/attendance",
        title: "Attendance",
        line: "Code, geofence, history",
      },
      {
        href: "/student/notices",
        title: "Notices",
        line: "Class announcements",
      },
      {
        href: "/student/messages",
        title: "Messages",
        line: "Private note to a teacher",
      },
      {
        href: "/student/quiz",
        title: "Quiz & exam",
        line: "Open work and scores",
      },
    ],
  },
  {
    title: "Records",
    items: [
      {
        href: "/student/results",
        title: "Results",
        line: "Published grades",
      },
      {
        href: "/student/course-plan",
        title: "Course plan",
        line: "Degree requirements",
      },
      {
        href: "/student/activities",
        title: "Activities",
        line: "Verified achievements",
      },
      {
        href: "/student/leave",
        title: "Leave & documents",
        line: "PDF forms and certificates",
      },
      {
        href: "/student/profile",
        title: "Profile",
        line: "Passport, visa & contact",
      },
    ],
  },
  {
    title: "Support",
    items: [
      {
        href: "/student/ema",
        title: "EMA support",
        line: "Ask about your record",
      },
      {
        href: "/student/map",
        title: "Campus map",
        line: "Find the classroom",
      },
      {
        href: "/student/notifications",
        title: "Alerts",
        line: "Leave decisions and warnings",
      },
    ],
  },
] as const;

const groupAccent: Record<string, string> = {
  Study:
    "from-[#eff6ff] to-[#f8fbff] text-[#1d4ed8] ring-[#dbeafe] group-hover:from-[#1d4ed8] group-hover:to-[#0b3b9e] group-hover:ring-[#1d4ed8]",
  Records:
    "from-[#eef2ff] to-[#f8faff] text-[#4338ca] ring-[#e0e7ff] group-hover:from-[#4338ca] group-hover:to-[#312e81] group-hover:ring-[#4338ca]",
  Support:
    "from-[#ecfeff] to-[#f7feff] text-[#0e7490] ring-[#cffafe] group-hover:from-[#0e7490] group-hover:to-[#155e75] group-hover:ring-[#0e7490]",
};

const attentionIcons: Record<string, string> = {
  attendance:
    "M9 12.5l2 2 4-4.5M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  document:
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
  bell: "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  leave: "M7 3v3M17 3v3M4 8h16M5 6h14v15H5zM9 12h6M9 16h4",
};

const attentionTone: Record<string, string> = {
  bad: "border-red-200/80 bg-red-50/70 text-red-700",
  warn: "border-amber-200/80 bg-amber-50/70 text-[#92400e]",
  info: "border-[#cfe0fb] bg-[#eff6ff]/80 text-[#1d4ed8]",
};

const statIcons = [
  "M7 3v3M17 3v3M4 9h16M5 5h14v15H5z",
  "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
  "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
];

const quickIcons = {
  check: "M5 12.5l4.2 4L19 7",
  chat: "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4zM8 9h8M8 12.5h5",
  map: "M9 21l-6-3V4l6 3 6-3 6 3v14l-6-3-6 3M9 7v14M15 4v14",
  leave:
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
};

export default async function StudentPage() {
  const { supabase, user, profile } = await requireRole("student");

  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  // Reminder upkeep only writes alerts for future visits, so it runs after the
  // response instead of adding several round trips to the dashboard.
  after(async () => {
    try {
      await syncStudentReminders(supabase, user.id);
    } catch {
      // A reminder write failure must not affect the page.
    }
  });

  // Everything the dashboard needs is asked for in one wave. Only the routine
  // depends on the class memberships, and only the avatar depends on contact.
  const [
    { data: stats },
    { data: notices },
    { data: memberships },
    { data: leave },
    // A `head: true` count query returns the number in `count`, never in `data`,
    // so reading `data` here reported zero unread alerts however many there were.
    { count: unreadAlerts },
    contact,
    identityDocuments,
    adjustedRows,
  ] = await Promise.all([
    supabase
      .from("attendance_stats")
      .select("sessions_held, sessions_attended, percentage, below_threshold")
      .eq("student_id", user.id)
      .maybeSingle(),
    supabase
      .from("notices")
      .select("id, title, published_at")
      .order("published_at", { ascending: false })
      .limit(3),
    supabase.from("class_members").select("class_id").eq("student_id", user.id),
    supabase
      .from("leave_requests")
      .select("status, from_date, to_date")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
    getContact(supabase, user.id),
    getStudentDocuments(supabase, user.id),
    getAdjustedStats(supabase, user.id),
  ]);

  const classIds = (memberships ?? []).map((m) => m.class_id);

  const [scheduleResult, avatarSigned] = await Promise.all([
    classIds.length > 0
      ? supabase
          .from("class_schedule")
          .select(
            "id, class_id, weekday, start_time, end_time, room, building_id, classes(code, name)",
          )
          .in("class_id", classIds)
      : Promise.resolve({ data: null, error: null }),
    contact.avatar_url && !contact.avatar_url.startsWith("http")
      ? supabase.storage
          .from("documents")
          .createSignedUrl(contact.avatar_url, 300)
      : Promise.resolve({ data: null }),
  ]);

  let schedule: ScheduleRow[] = [];
  if (!scheduleResult.error) {
    schedule = (scheduleResult.data ?? []) as unknown as ScheduleRow[];
  }
  if (schedule.length === 0 && profile.university === ZZU_UNIVERSITY) {
    schedule = zzuSchedule;
  }

  const next = nextClass(schedule);
  const today = todayClasses(schedule);
  const week = semesterWeek(new Date());
  const wall = chinaNow();
  const hour = wall.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const firstName = (profile.full_name ?? "student").split(/\s+/)[0];

  // The photo lives in the private bucket, so the dashboard shows a
  // short-lived signed URL (the raw storage path will not load in an <img>).
  let avatarUrl: string | null = null;
  if (contact.avatar_url?.startsWith("http")) {
    avatarUrl = contact.avatar_url;
  } else if (contact.avatar_url) {
    avatarUrl = avatarSigned.data?.signedUrl ?? null;
  }
  const contactInitials =
    (contact.full_name ?? profile.full_name ?? "ST")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "ST";

  const passport = identityDocuments.find((d) => d.extract.type === "passport");
  const visa = identityDocuments.find((d) => d.extract.type === "visa");
  const permit = identityDocuments.find(
    (d) => d.extract.type === "residence_permit",
  );

  // A document expiring within a month warns the student and their teachers;
  // the writes are deferred so they never delay the dashboard.
  const expiring = expiringDocuments(identityDocuments);
  if (expiring.length > 0) {
    after(async () => {
      try {
        await notifyDocumentExpiries(supabase, user.id);
      } catch {
        // The visual warning still appears on this page.
      }
    });
  }

  // Approved leave is taken out of the denominator before the ring is drawn.
  const attendance = combineStats(adjustedRows);
  const pct = attendance.percentage;
  const below = attendance.below;
  const toThreshold = sessionsToThreshold(attendance);
  const advice = below
    ? toThreshold === 1
      ? t("Attend the next session to reach 75%.")
      : t("Attend the next {n} sessions to reach 75%.", { n: toThreshold })
    : t("Keep above 75% to stay eligible for the exam.");
  const todayLabel = new Date().toLocaleDateString(dateLocale(locale), {
    timeZone: "Asia/Shanghai",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  // Everything that is genuinely waiting on the student, from their own rows.
  const attention: {
    key: string;
    tone: "bad" | "warn" | "info";
    icon: string;
    title: string;
    detail: string;
    href: string;
  }[] = [];
  if (pct !== null && below) {
    attention.push({
      key: "attendance",
      tone: "bad",
      icon: "attendance",
      title: t("Below 75%"),
      detail: advice,
      href: "/student/attendance",
    });
  }
  if (expiring.length > 0) {
    const first = expiring[0];
    const extra = expiring.length > 1 ? ` · +${expiring.length - 1}` : "";
    attention.push({
      key: "documents",
      tone: "warn",
      icon: "document",
      title: t("Expiring soon"),
      detail: `${t(kindLabel(first.document.extract.type))} · ${t(
        "{n} days left",
        { n: first.days },
      )}${extra}`,
      href: "/student/profile",
    });
  }
  if ((unreadAlerts ?? 0) > 0) {
    attention.push({
      key: "alerts",
      tone: "info",
      icon: "bell",
      title: t("Unread alerts"),
      detail: t("{n} unread", { n: unreadAlerts ?? 0 }),
      href: "/student/notifications",
    });
  }
  if (leave?.status === "pending") {
    attention.push({
      key: "leave",
      tone: "info",
      icon: "leave",
      title: t("Leave request"),
      detail: t("Awaiting review"),
      href: "/student/leave",
    });
  }

  const hero = (
    <header className="student-hero mb-5 rounded-2xl px-5 py-6 text-white sm:px-7 sm:py-7">
      <HeroArt />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#bfdbfe] backdrop-blur">
            <span aria-hidden className="relative flex h-1.5 w-1.5">
              <span className="pulse-ring absolute inset-0 rounded-full bg-emerald-300" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-300" />
            </span>
            {t("Student portal")}
          </span>
          {pct !== null ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                below
                  ? "border-red-300/25 bg-red-400/10 text-red-100"
                  : "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
              }`}
            >
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${
                  below ? "bg-red-300" : "bg-emerald-300"
                }`}
              />
              {below ? t("Below 75%") : t("On track")}
            </span>
          ) : null}
          {unreadAlerts ? (
            <Link
              href="/student/notifications"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[10px] font-medium text-white/75 transition hover:border-white/25 hover:bg-white/15 hover:text-white"
            >
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-[#93c5fd]"
              />
              {t("{n} unread", { n: unreadAlerts })}
            </Link>
          ) : null}
        </div>

        <h1 className="display mt-3 text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-white sm:text-[36px]">
          {t(greeting)}, {firstName}
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">
          {todayLabel} · {t("Teaching week {n}", { n: week })} ·{" "}
          {t("Zhengzhou time")}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link
            href="/student/attendance"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-[12px] font-semibold text-[#0b3b8f] shadow-[0_10px_24px_-14px_rgba(0,0,0,0.7)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#eff6ff] active:translate-y-0"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d={quickIcons.check} />
            </svg>
            {t("Mark attendance")}
          </Link>
          <Link
            href="/student/ema"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2 text-[12px] font-semibold text-white backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/15 active:translate-y-0"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d={quickIcons.chat} />
            </svg>
            {t("Ask EMA")}
          </Link>
          <Link
            href="/student/map"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2 text-[12px] font-semibold text-white backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/15 active:translate-y-0"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d={quickIcons.map} />
            </svg>
            {t("Campus map")}
          </Link>
          <Link
            href="/student/leave"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2 text-[12px] font-semibold text-white backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/15 active:translate-y-0"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d={quickIcons.leave} />
            </svg>
            {t("Leave & documents")}
          </Link>
        </div>
      </div>
    </header>
  );

  return (
    <StudentShell
      profile={profile}
      current="/student"
      title={`${t(greeting)}, ${firstName}`}
      subtitle={`${todayLabel} · ${t("Teaching week {n}", { n: week })} · ${t("Zhengzhou time")}`}
      hero={hero}
    >
      <DocumentExpiryPopup
        items={expiring.map(({ document, days }) => ({
          id: document.id,
          kind: kindLabel(document.extract.type),
          number: document.extract.number ?? null,
          expires: documentDate(document.extract.expires_on) ?? "",
          days,
        }))}
      />

      {/* What is actually waiting on the student, from their own record. */}
      <section
        aria-label={t("Needs your attention")}
        className="mb-5 rounded-2xl border border-[#e3e8f1] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-28px_rgba(15,23,42,0.3)] sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#0f172a]">
            <span
              aria-hidden
              className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#1d4ed8]/80"
            />
            {t("Needs your attention")}
          </h2>
          {attention.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700">
              <CheckMark className="h-3 w-3" />
              {t("You're all caught up.")}
            </span>
          ) : (
            <span className="tabular inline-flex items-center rounded-full border border-[#e3e8f1] bg-[#f8fafc] px-2 py-0.5 text-[10px] font-semibold text-[#64748b]">
              {attention.length}
            </span>
          )}
        </div>

        {attention.length > 0 ? (
          <div className="motion-stagger mt-3.5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {attention.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="group flex items-start gap-3 rounded-xl border border-[#e6edf5] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-3 transition duration-150 hover:-translate-y-0.5 hover:border-[#cbd9ea] hover:shadow-[0_14px_28px_-22px_rgba(15,23,42,0.4)]"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${attentionTone[item.tone]}`}
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d={attentionIcons[item.icon]} />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold leading-snug text-[#1e293b]">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug text-[#64748b]">
                    {item.detail}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="mt-1 text-[11px] text-[#94a3b8] transition group-hover:translate-x-0.5 group-hover:text-[#1d4ed8] rtl:group-hover:-translate-x-0.5"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {next ? (
          <NextClassCountdown
            name={next.classes?.name ?? "Class"}
            code={next.classes?.code ?? ""}
            room={next.room}
            start={next.start.toISOString()}
            end={next.end.toISOString()}
            serverNow={Date.now()}
          />
        ) : (
          <Card title={t("Next class")}>
            <EmptyState title={t("No routine yet")}>
              {t(
                "Once your weekly routine is added, the next class and its countdown will show here.",
              )}
            </EmptyState>
          </Card>
        )}

        <Card
          title={t("Attendance")}
          action={
            <Link
              href="/student/attendance"
              className="inline-flex items-center gap-1 rounded-full border border-[#dbeafe] bg-[#eff6ff] px-2.5 py-1 text-[10.5px] font-semibold text-[#1d4ed8] transition hover:border-[#93c5fd] hover:bg-[#e0efff]"
            >
              {t("Mark now")}
              <span aria-hidden>→</span>
            </Link>
          }
        >
          {pct === null ? (
            <EmptyState title={t("No sessions recorded")}>
              {t("Mark your first class and the record starts here.")}
            </EmptyState>
          ) : (
            <>
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
                <AttendanceRing percentage={pct} below={below} size={104} />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#334155]">
                    {t("{n} of {total} sessions", {
                      n: stats?.sessions_attended ?? 0,
                      total: stats?.sessions_held ?? 0,
                    })}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#64748b]">
                    {t("Exact {pct}% · threshold 75%", {
                      pct: formatPercent(pct),
                    })}
                  </p>
                  <div className="mt-2">
                    {below ? (
                      <Badge tone="bad">{t("Below 75%")}</Badge>
                    ) : (
                      <Badge tone="good">{t("On track")}</Badge>
                    )}
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                    {advice}
                    {attendance.excused > 0
                      ? ` ${t("{n} sessions excused by approved leave.", {
                          n: attendance.excused,
                        })}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#e6edf5] bg-[#f8fafc] px-3.5 py-3">
                <div className="flex items-center justify-between text-[9.5px] font-medium uppercase tracking-[0.1em] text-[#64748b]">
                  <span>0%</span>
                  <span className="text-[#b45309]">
                    {t("75% required")}
                  </span>
                  <span>100%</span>
                </div>
                <div className="relative mt-1.5 h-2 rounded-full bg-[#e9edf1]">
                  <div
                    className={`bar-grow h-2 rounded-full transition-[width] duration-700 ${
                      below ? "bg-red-500" : "bg-[#1d4ed8]"
                    }`}
                    style={{
                      width: `${Math.min(Math.max(pct, 0), 100)}%`,
                    }}
                  />
                  <span
                    aria-hidden
                    className="absolute -top-1 h-4 w-[2px] rounded bg-[#b45309]"
                    style={{ insetInlineStart: "75%" }}
                  />
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Identity documents and contact, read from the student's own record.
          Kenza, Fahim and Akib all get this same card; only the rows differ. */}
      <div className="mt-4">
        <Card
          title={t("Passport, visa & contact")}
          action={
            <Link
              href="/student/profile"
              className="inline-flex items-center gap-1 rounded-full border border-[#dbeafe] bg-[#eff6ff] px-2.5 py-1 text-[10.5px] font-semibold text-[#1d4ed8] transition hover:border-[#93c5fd] hover:bg-[#e0efff]"
            >
              {t("Open profile")}
              <span aria-hidden>→</span>
            </Link>
          }
        >
          <div className="mb-4 flex items-center gap-3 border-b border-[#eef2f7] pb-4">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={contact.full_name ?? t("Profile photo")}
                className="h-12 w-12 shrink-0 rounded-full border border-[#dbe4ef] object-cover shadow-[0_6px_14px_-10px_rgba(15,23,42,0.5)]"
              />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1d4ed8] to-[#0b3b9e] text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(29,78,216,0.9)] ring-2 ring-white">
                {contactInitials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-[#0f172a]">
                {contact.full_name}
              </p>
              <p className="truncate text-[11.5px] text-[#64748b]">
                {programmeLabel(contact)}
              </p>
              <p className="truncate text-[11px] text-[#64748b]">
                {profile.university === ZZU_UNIVERSITY
                  ? `Semester ${zzuCoursePlan.currentSemester} of 8 · ${contact.student_no}`
                  : contact.student_no}
              </p>
            </div>
          </div>

          {identityDocuments.length === 0 && !contact.phone ? (
            <EmptyState title={t("No identity documents on file yet")}>
              {t(
                "Your passport, visa and phone number appear here once they are recorded. Open your profile to attach a scan.",
              )}
            </EmptyState>
          ) : (
            <>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-[#e6edf5] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-3.5">
                  <p className="flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8]">
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M5 5h14v14H5zM8 9h8M8 13h5M15.5 17h.01" />
                      </svg>
                    </span>
                    {t("Passport")}
                  </p>
                  <p className="tabular mt-2.5 text-[14px] font-semibold text-[#0f172a]">
                    {passport?.extract.number
                      ? maskIdentityNumber(passport.extract.number)
                      : t("Not on file")}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#64748b]">
                    {passport?.extract.expires_on
                      ? t("Expires {date} · {n} days left", {
                          date:
                            documentDate(passport.extract.expires_on) ?? "",
                          n: daysUntil(passport.extract.expires_on) ?? 0,
                        })
                      : passport
                        ? t("No expiry recorded")
                        : t("Add your passport details and scan")}
                  </p>
                </div>

                <div className="rounded-xl border border-[#e6edf5] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-3.5">
                  <p className="flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8]">
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M4 7h16v10H4zM8 12h.01M12 12h.01M16 12h.01M7 17h10" />
                      </svg>
                    </span>
                    {t("Visa")}
                  </p>
                  <p className="mt-2.5 text-[14px] font-semibold text-[#0f172a]">
                    {visa
                      ? `${visa.extract.category ?? t("Visa")} · ${
                          visa.extract.number
                            ? maskIdentityNumber(visa.extract.number)
                            : ""
                        }`
                      : permit
                        ? t("Residence permit on file")
                        : t("Not on file")}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#64748b]">
                    {permit
                      ? `${permit.extract.number ? maskIdentityNumber(permit.extract.number) : t("Permit")} · ${t("valid until")} ${permit.extract.expires_on ?? "—"}`
                      : visa
                        ? t("Residence permit not on file")
                        : t("Add your visa or residence permit")}
                  </p>
                </div>

                <div className="rounded-xl border border-[#e6edf5] bg-[linear-gradient(180deg,#ffffff_0%,#f8fbff_100%)] p-3.5">
                  <p className="flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8]">
                      <svg
                        aria-hidden
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
                      </svg>
                    </span>
                    {t("Phone")}
                  </p>
                  <p className="tabular mt-2.5 text-[14px] font-semibold text-[#0f172a]">
                    {contact.phone ?? t("Not on file")}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-[#64748b]">
                    {contact.department ?? profile.university ?? ""}
                  </p>
                </div>
              </div>

              {visa && !permit ? (
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[#92400e]">
                  <span
                    aria-hidden
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d97706]"
                  />
                  <span>
                    {t(
                      "An X1 visa only sets an entry deadline, not how long you may stay. Add your residence permit so its expiry can be tracked.",
                    )}
                  </span>
                </p>
              ) : null}
            </>
          )}
        </Card>
      </div>

      {/* Four facts, not four decorations. */}
      <div className="motion-stagger mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: t("Classes today"),
            value: String(today.length),
            note: today.length === 1 ? t("session") : t("sessions"),
            href: "/student/routine",
            tone: "text-[#1d4ed8]",
          },
          {
            label: t("Credits in progress"),
            value: String(zzuTakingCredits),
            note: t("of {n} required", { n: zzuRequiredCredits }),
            href: "/student/course-plan",
            tone: "text-[#4338ca]",
          },
          {
            label: t("Unread alerts"),
            value: String(unreadAlerts ?? 0),
            note: t("needing attention"),
            href: "/student/notifications",
            tone:
              (unreadAlerts ?? 0) > 0 ? "text-[#b45309]" : "text-[#0e7490]",
          },
          {
            label: t("Leave request"),
            value: leave
              ? t(leave.status.charAt(0).toUpperCase() + leave.status.slice(1))
              : "—",
            note: leave
              ? `${leave.from_date} → ${leave.to_date}`
              : t("none sent"),
            href: "/student/leave",
            tone:
              leave?.status === "pending"
                ? "text-[#b45309]"
                : "text-[#0f172a]",
          },
        ].map((item, index) => (
          <Link
            key={item.label}
            href={item.href}
            className="group relative overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd6e5] hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.35)]"
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#1d4ed8]/70 to-transparent opacity-0 transition group-hover:opacity-100"
            />
            <span className="flex items-start justify-between gap-2">
              <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
                {item.label}
              </span>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e6edf5] bg-[#f8fbff] ${item.tone}`}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <path d={statIcons[index]} />
                </svg>
              </span>
            </span>
            <p className="display mt-2.5 truncate text-[24px] font-semibold capitalize leading-none tracking-[-0.02em] text-[#0f172a]">
              {item.value}
            </p>
            <p className="mt-1.5 truncate text-[10.5px] text-[#64748b]">
              {item.note}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card
          title={t("Today at Zhengzhou")}
          action={<Badge tone="info">{t("Week {n}", { n: week })}</Badge>}
        >
          {today.length === 0 ? (
            <EmptyState title={t("No classes scheduled today")}>
              {t(
                "Enjoy the quiet day, or check the full week for what is coming.",
              )}
            </EmptyState>
          ) : (
            <ul className="space-y-1.5">
              {today.map((row) => {
                const nowMs = Date.now();
                const live =
                  row.start.getTime() <= nowMs && row.end.getTime() >= nowMs;
                return (
                  <li
                    key={row.id}
                    className={`flex items-center gap-3 rounded-xl border px-2.5 py-2.5 transition ${
                      live
                        ? "border-[#bfdbfe] bg-[#eff6ff]"
                        : "border-transparent hover:border-[#e8eef7] hover:bg-[#fbfdff]"
                    }`}
                  >
                    <div className="w-[54px] shrink-0">
                      <p className="tabular text-[12.5px] font-semibold text-[#0f172a]">
                        {row.start_time.slice(0, 5)}
                      </p>
                      <p className="tabular text-[10.5px] text-[#64748b]">
                        {row.end_time.slice(0, 5)}
                      </p>
                    </div>
                    <span
                      aria-hidden
                      className={`h-8 w-[2px] rounded-full ${
                        live ? "bg-[#1d4ed8]" : "bg-[#e5ebf3]"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#1e293b]">
                        {row.classes?.name}
                      </p>
                      <p className="truncate text-[11px] text-[#64748b]">
                        {row.classes?.code}
                        {row.room ? ` · ${row.room}` : ""}
                      </p>
                    </div>
                    {live ? <Badge tone="good">{t("Now")}</Badge> : null}
                  </li>
                );
              })}
            </ul>
          )}
          <Link
            href="/student/routine"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#dbeafe] bg-[#eff6ff] px-3 py-1.5 text-[11px] font-semibold text-[#1d4ed8] transition hover:border-[#93c5fd] hover:bg-[#e0efff]"
          >
            {t("Full week")}
            <span aria-hidden>→</span>
          </Link>
        </Card>

        <Card
          title={t("Latest notices")}
          action={
            <Link
              href="/student/notices"
              className="text-[11px] font-semibold text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2 hover:decoration-[#1d4ed8]"
            >
              {t("All")}
            </Link>
          }
        >
          {notices && notices.length > 0 ? (
            <ul className="space-y-2">
              {notices.map((n) => (
                <li
                  key={n.id}
                  className="rounded-xl border border-[#eef2f7] bg-[linear-gradient(180deg,#ffffff_0%,#f9fbfe_100%)] px-3 py-2.5 transition hover:border-[#dbe7f5] hover:bg-white"
                >
                  <p className="text-[12.5px] font-medium leading-snug text-[#1e293b]">
                    {n.title}
                  </p>
                  <p className="mt-1 text-[10.5px] text-[#64748b]">
                    {new Date(n.published_at).toLocaleDateString(
                      dateLocale(locale),
                      {
                        timeZone: "Asia/Shanghai",
                        day: "numeric",
                        month: "short",
                      },
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-[#dbe4f0] bg-[#f8fafc] px-3.5 py-3 text-[12px] leading-relaxed text-[#64748b]">
              {t(
                "Nothing has been published yet. Notices from your teachers will appear here.",
              )}
            </p>
          )}
        </Card>
      </div>

      <div className="mt-9 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="display text-[19px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            {t("Your modules")}
          </h2>
          <p className="mt-0.5 text-[11.5px] text-[#64748b]">
            {t("All your tools, one login")}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94a3b8] sm:inline-flex">
          <span aria-hidden className="h-1 w-1 rounded-full bg-[#1d4ed8]" />
          {t("Student portal")}
        </span>
      </div>

      {moduleGroups.map((group) => (
        <div key={group.title} className="mt-5">
          <h3 className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7b8aa0]">
            <span
              aria-hidden
              className="h-1 w-1 rounded-full bg-[#1d4ed8]/70"
            />
            {t(group.title)}
            <span
              aria-hidden
              className="h-px flex-1 bg-gradient-to-r from-[#e6edf5] to-transparent"
            />
          </h3>
          <div className="motion-stagger mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 rounded-2xl border border-[#e3e8f1] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd6e5] hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.35)]"
              >
                {item.href === "/student/ema" ? (
                  <EmaMark size={38} className="mt-0.5 shrink-0 rounded-xl" />
                ) : (
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 transition duration-200 group-hover:text-white ${groupAccent[group.title]}`}
                  >
                    <NavIcon path={moduleIcon(item.href)} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-[#1e293b]">
                    {t(item.title)}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-[#64748b]">
                    {t(item.line)}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="ms-auto translate-x-0 text-[#94a3b8] opacity-40 transition group-hover:translate-x-0.5 group-hover:text-[#1d4ed8] group-hover:opacity-100 rtl:group-hover:-translate-x-0.5"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </StudentShell>
  );
}
