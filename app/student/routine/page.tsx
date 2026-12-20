import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { NextClassCountdown } from "@/components/NextClassCountdown";
import {
  chinaNow,
  nextClass,
  semesterWeek,
  weekClasses,
  type ScheduleRow,
} from "@/lib/student";
import { AcademicCalendar } from "@/components/AcademicCalendar";
import { ZZU_UNIVERSITY, zzuCalendar, zzuSchedule } from "@/lib/zzu-data";
import { getLocale } from "@/lib/locale";
import { dateLocale, translate } from "@/lib/i18n";

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default async function RoutinePage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const [{ data: memberships }, { data: calendar }] = await Promise.all([
    supabase
      .from("class_members")
      .select("class_id")
      .eq("student_id", user.id),
    supabase
      .from("academic_calendar")
      .select("id, title, kind, starts_on, ends_on")
      .eq("university", profile.university ?? "")
      .gte("ends_on", new Date().toISOString().slice(0, 10))
      .order("starts_on")
      .limit(10),
  ]);
  const classIds = (memberships ?? []).map((m) => m.class_id);

  let schedule: ScheduleRow[] = [];
  if (classIds.length > 0) {
    const { data, error } = await supabase
      .from("class_schedule")
      .select(
        "id, class_id, weekday, start_time, end_time, room, building_id, classes(code, name)",
      )
      .in("class_id", classIds)
      .order("weekday")
      .order("start_time");
    if (!error) schedule = (data ?? []) as unknown as ScheduleRow[];
  }

  // ZZU's official timetable is bundled until the same rows live in Supabase.
  if (schedule.length === 0 && profile.university === ZZU_UNIVERSITY) {
    schedule = zzuSchedule;
  }

  const next = nextClass(schedule);
  const week = semesterWeek(new Date());
  const weekRows = weekClasses(schedule);
  const todayIndex = chinaNow().getDay();

  // Monday of the current teaching week, so each day can carry a real date.
  const wall = chinaNow();
  const monday = new Date(wall);
  monday.setDate(wall.getDate() - ((wall.getDay() + 6) % 7));

  return (
    <StudentShell
      profile={profile}
      current="/student/routine"
      title={t("Class routine")}
      subtitle={t(
        "Your week, the next class, and a reminder 30 minutes before it starts.",
      )}
    >
      {next ? (
        <NextClassCountdown
          name={next.classes?.name ?? t("Class")}
          code={next.classes?.code ?? ""}
          room={next.room}
          start={next.start.toISOString()}
          end={next.end.toISOString()}
          serverNow={Date.now()}
        />
      ) : (
        <EmptyState title={t("No routine published yet")}>
          {t(
            "Once your classes are scheduled, the next class and its countdown will appear here. Ask your administrator to add the weekly routine.",
          )}
        </EmptyState>
      )}

      {/* `grid-cols-1` (and the explicit minmax zeros in the wide layout) is what
          keeps this column from growing to the longest course name: without it
          the single auto column takes the card's min-content — the un-truncated
          nowrap text — and the page scrolls sideways at 390 px. */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card
          title={t("This week")}
          action={<Badge tone="info">{t("Week {n}", { n: week })}</Badge>}
        >
          {weekRows.length === 0 ? (
            <EmptyState title={t("No classes this week")}>
              {t(
                "The routine is between teaching blocks, or the week has not been published yet.",
              )}
            </EmptyState>
          ) : (
            <div className="space-y-1">
              {days.map((day, index) => {
                const rows = weekRows.filter((row) => row.weekday === index);
                if (rows.length === 0) return null;
                const date = new Date(monday);
                date.setDate(monday.getDate() + (index === 0 ? 6 : index - 1));
                const isToday = index === todayIndex;

                return (
                  <div
                    key={day}
                    className={`rounded-xl px-2.5 py-2 ${
                      isToday ? "bg-[#f1f5f9]" : ""
                    }`}
                  >
                    <div className="flex items-baseline justify-between">
                      <p
                        className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] ${
                          isToday ? "text-[#92400e]" : "text-[#64748b]"
                        }`}
                      >
                        {t(day).slice(0, 3)}
                        <span className="ml-1.5 font-normal normal-case tracking-normal">
                          {date.getDate()}{" "}
                          {date.toLocaleString(dateLocale(locale), {
                            month: "short",
                          })}
                        </span>
                      </p>
                      {isToday ? <Badge tone="warn">{t("Today")}</Badge> : null}
                    </div>

                    <ul className="mt-1.5 space-y-1">
                      {rows.map((row) => (
                        <li
                          key={row.id}
                          className="flex items-center gap-3 rounded-lg border border-[#e9edf1] bg-white px-3 py-2"
                        >
                          <div className="w-[82px] shrink-0">
                            <p className="tabular whitespace-nowrap text-[11.5px] font-semibold text-[#1e293b]">
                              {row.start_time.slice(0, 5)}–
                              {row.end_time.slice(0, 5)}
                            </p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                              {row.classes?.name}
                            </p>
                            <p className="truncate text-[10.5px] text-[#64748b]">
                              {row.classes?.code}
                              {row.room ? ` · ${row.room}` : ""}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title={t("University calendar — Autumn 2026")}>
          <AcademicCalendar
            events={
              profile.university === ZZU_UNIVERSITY
                ? zzuCalendar
                : (calendar ?? []).map((event) => ({
                    title: event.title,
                    kind: event.kind as
                      "semester" | "holiday" | "exam" | "other",
                    starts_on: event.starts_on,
                    ends_on: event.ends_on,
                  }))
            }
          />
        </Card>
      </div>
    </StudentShell>
  );
}
