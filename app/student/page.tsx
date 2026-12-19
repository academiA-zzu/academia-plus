import Link from "next/link";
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

const modules = [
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
    href: "/student/quiz",
    title: "Quiz & exam",
    line: "Open work and scores",
  },
  {
    href: "/student/ema",
    title: "EMA support",
    line: "Ask about your record",
  },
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
    href: "/student/map",
    title: "Campus map",
    line: "Find the classroom",
  },
];

export default async function StudentPage() {
  const { supabase, user, profile } = await requireRole("student");

  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  // Reminder upkeep runs alongside the reads instead of blocking first paint.
  const reminderUpkeep = syncStudentReminders(supabase, user.id);

  const [
    { data: stats },
    { data: notices },
    { data: memberships },
    { data: leave },
    // A `head: true` count query returns the number in `count`, never in `data`,
    // so reading `data` here reported zero unread alerts however many there were.
    { count: unreadAlerts },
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
  ]);

  await reminderUpkeep;

  const classIds = (memberships ?? []).map((m) => m.class_id);
  let schedule: ScheduleRow[] = [];
  if (classIds.length > 0) {
    const { data, error } = await supabase
      .from("class_schedule")
      .select(
        "id, class_id, weekday, start_time, end_time, room, building_id, classes(code, name)",
      )
      .in("class_id", classIds);
    if (!error) schedule = (data ?? []) as unknown as ScheduleRow[];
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

  const [contact, identityDocuments] = await Promise.all([
    getContact(supabase, user.id),
    getStudentDocuments(supabase, user.id),
  ]);
  const passport = identityDocuments.find((d) => d.extract.type === "passport");
  const visa = identityDocuments.find((d) => d.extract.type === "visa");
  const permit = identityDocuments.find(
    (d) => d.extract.type === "residence_permit",
  );

  // A document expiring within a month warns the student and their teachers.
  const expiring = expiringDocuments(identityDocuments);
  if (expiring.length > 0) await notifyDocumentExpiries(supabase, user.id);

  // Approved leave is taken out of the denominator before the ring is drawn.
  const attendance = combineStats(await getAdjustedStats(supabase, user.id));
  const pct = attendance.percentage;
  const below = attendance.below;
  const toThreshold = sessionsToThreshold(attendance);
  const todayLabel = new Date().toLocaleDateString(dateLocale(locale), {
    timeZone: "Asia/Shanghai",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <StudentShell
      profile={profile}
      current="/student"
      title={`${t(greeting)}, ${firstName}`}
      subtitle={`${todayLabel} · ${t("Teaching week {n}", { n: week })} · ${t("Zhengzhou time")}`}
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
              className="text-[11px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
            >
              {t("Mark now")}
            </Link>
          }
        >
          {pct === null ? (
            <EmptyState title={t("No sessions recorded")}>
              {t("Mark your first class and the record starts here.")}
            </EmptyState>
          ) : (
            // On a phone the ring sat beside the advice and squeezed it; the
            // advice is the next action, so it now sits under the ring and is
            // read at 14 px instead of 11 px.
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
                  {t("Exact {pct}% · threshold 75%", { pct: formatPercent(pct) })}
                </p>
                <div className="mt-2">
                  {below ? (
                    <Badge tone="bad">{t("Below 75%")}</Badge>
                  ) : (
                    <Badge tone="good">{t("On track")}</Badge>
                  )}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#475569]">
                  {below
                    ? toThreshold === 1
                      ? t("Attend the next session to reach 75%.")
                      : t("Attend the next {n} sessions to reach 75%.", {
                          n: toThreshold,
                        })
                    : t("Keep above 75% to stay eligible for the exam.")}
                  {attendance.excused > 0
                    ? ` ${t("{n} sessions excused by approved leave.", { n: attendance.excused })}`
                    : ""}
                </p>
              </div>
            </div>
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
              className="text-[11px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
            >
              {t("Open profile")}
            </Link>
          }
        >
          <div className="mb-4 flex items-center gap-3 border-b border-[#eef0f3] pb-4">
            {contact.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={contact.avatar_url}
                alt={contact.full_name ?? "Profile photo"}
                className="h-14 w-14 shrink-0 rounded-full border border-[#e5e7eb] object-cover"
              />
            ) : null}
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
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    {t("Passport")}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold text-[#0f172a]">
                    {passport?.extract.number
                      ? maskIdentityNumber(passport.extract.number)
                      : t("Not on file")}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#64748b]">
                    {passport?.extract.expires_on
                      ? t("Expires {date} · {n} days left", {
                          date: documentDate(passport.extract.expires_on) ?? "",
                          n: daysUntil(passport.extract.expires_on) ?? 0,
                        })
                      : passport
                        ? t("No expiry recorded")
                        : t("Add your passport details and scan")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    {t("Visa")}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold text-[#0f172a]">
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
                  <p className="mt-0.5 text-[11.5px] text-[#64748b]">
                    {permit
                      ? `${permit.extract.number ? maskIdentityNumber(permit.extract.number) : t("Permit")} · ${t("valid until")} ${permit.extract.expires_on ?? "—"}`
                      : visa
                        ? t("Residence permit not on file")
                        : t("Add your visa or residence permit")}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                    {t("Phone")}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold text-[#0f172a]">
                    {contact.phone ?? t("Not on file")}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#64748b]">
                    {contact.department ?? profile.university ?? ""}
                  </p>
                </div>
              </div>

              {visa && !permit ? (
                <p className="mt-4 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11.5px] leading-relaxed text-[#92400e]">
                  {t(
                    "An X1 visa only sets an entry deadline, not how long you may stay. Add your residence permit so its expiry can be tracked.",
                  )}
                </p>
              ) : null}
            </>
          )}
        </Card>
      </div>

      {/* Four facts, not four decorations. */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: t("Classes today"),
            value: String(today.length),
            note: today.length === 1 ? t("session") : t("sessions"),
            href: "/student/routine",
          },
          {
            label: t("Credits in progress"),
            value: String(zzuTakingCredits),
            note: t("of {n} required", { n: zzuRequiredCredits }),
            href: "/student/course-plan",
          },
          {
            label: t("Unread alerts"),
            value: String(unreadAlerts ?? 0),
            note: t("needing attention"),
            href: "/student/notifications",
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
          },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group relative overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white px-4 py-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd6e5] hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.35)]"
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#1d4ed8]/70 to-transparent opacity-0 transition group-hover:opacity-100"
            />
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
              {item.label}
            </p>
            <p className="display mt-2 truncate text-[24px] font-semibold capitalize leading-none tracking-[-0.02em] text-[#0f172a]">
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
            <ul className="space-y-1">
              {today.map((row) => {
                const nowMs = Date.now();
                const live =
                  row.start.getTime() <= nowMs && row.end.getTime() >= nowMs;
                return (
                  <li
                    key={row.id}
                    className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 ${
                      live ? "bg-[#eff6ff]" : ""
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
                        live ? "bg-[#1d4ed8]" : "bg-[#e5e7eb]"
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
            className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-[#1d4ed8]"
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
              className="text-[11px] text-[#1d4ed8]"
            >
              {t("All")}
            </Link>
          }
        >
          {notices && notices.length > 0 ? (
            <ul className="space-y-3">
              {notices.map((n) => (
                <li key={n.id} className="border-l-2 border-[#e5e7eb] pl-3">
                  <p className="text-[12.5px] font-medium leading-snug text-[#1e293b]">
                    {n.title}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#64748b]">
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
            <p className="text-[12.5px] text-[#64748b]">
              {t(
                "Nothing has been published yet. Notices from your teachers will appear here.",
              )}
            </p>
          )}
        </Card>
      </div>

      <div className="mt-7 flex items-end justify-between">
        <h2 className="display text-[17px] font-semibold text-[#0f172a]">
          {t("Your modules")}
        </h2>
        <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#64748b]">
          {t("Eleven tools, one login")}
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-start gap-3 rounded-2xl border border-[#e3e8f1] bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd6e5] hover:shadow-[0_16px_34px_-24px_rgba(15,23,42,0.35)]"
          >
            {item.href === "/student/ema" ? (
              <EmaMark size={38} className="mt-0.5 shrink-0 rounded-xl" />
            ) : (
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#eff6ff] to-[#f8fbff] text-[#1d4ed8] ring-1 ring-[#dbeafe] transition group-hover:from-[#1d4ed8] group-hover:to-[#0b3b9e] group-hover:text-white group-hover:ring-[#1d4ed8]">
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
              className="ms-auto translate-x-0 text-[#94a3b8] opacity-40 transition group-hover:translate-x-0.5 group-hover:text-[#1d4ed8] group-hover:opacity-100"
            >
              →
            </span>
          </Link>
        ))}
      </div>
    </StudentShell>
  );
}
