import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { NextClassCountdown } from "@/components/NextClassCountdown";
import { nextClass, upcomingClasses, type ScheduleRow } from "@/lib/student";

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

  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", user.id);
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

  const next = nextClass(schedule);

  const { data: calendar } = await supabase
    .from("academic_calendar")
    .select("id, title, kind, starts_on, ends_on")
    .eq("university", profile.university ?? "")
    .gte("ends_on", new Date().toISOString().slice(0, 10))
    .order("starts_on")
    .limit(10);

  return (
    <StudentShell
      profile={profile}
      current="/student/routine"
      title="Class routine"
      subtitle="Your week, the next class, and a reminder 30 minutes before it starts."
    >
      {next ? (
        <NextClassCountdown
          name={next.classes?.name ?? "Class"}
          code={next.classes?.code ?? ""}
          room={next.room}
          start={next.start.toISOString()}
          end={next.end.toISOString()}
        />
      ) : (
        <EmptyState title="No routine published yet">
          Once your classes are scheduled, the next class and its countdown will
          appear here. Ask your administrator to add the weekly routine.
        </EmptyState>
      )}

      <div className="mt-6">
        <Card title="University calendar">
          {!calendar || calendar.length === 0 ? (
            <p className="text-sm text-slate-500">
              No semester dates or holidays published yet. [need from NK]
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {calendar.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span>{event.title}</span>
                  <span className="text-xs text-slate-500">
                    {event.starts_on}
                    {event.ends_on && event.ends_on !== event.starts_on
                      ? ` → ${event.ends_on}`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="This week">
          {schedule.length === 0 ? (
            <p className="text-sm text-slate-500">No scheduled classes.</p>
          ) : (
            <div className="space-y-4">
              {days.map((day, index) => {
                const rows = upcomingClasses(schedule).filter(
                  (c) => c.weekday === index,
                );
                const unique = rows.filter(
                  (row, i, arr) => arr.findIndex((x) => x.id === row.id) === i,
                );
                if (unique.length === 0) return null;
                return (
                  <div key={day}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {day}
                    </p>
                    <ul className="mt-1 divide-y divide-slate-100">
                      {unique.map((row) => (
                        <li
                          key={row.id}
                          className="flex items-center justify-between py-2 text-sm"
                        >
                          <span className="font-medium">
                            {row.classes?.code} · {row.classes?.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {row.start_time.slice(0, 5)}–
                            {row.end_time.slice(0, 5)}
                            {row.room ? ` · ${row.room}` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </StudentShell>
  );
}
