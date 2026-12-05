import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { NextClassCountdown } from "@/components/NextClassCountdown";
import { nextClass, type ScheduleRow } from "@/lib/student";
import { ZZU_UNIVERSITY, zzuSchedule } from "@/lib/zzu-data";
import { syncStudentReminders } from "@/lib/reminders";

export default async function StudentPage() {
  const { supabase, user, profile } = await requireRole("student");
  await syncStudentReminders(supabase, user.id);

  const [
    { data: stats },
    { data: notices },
    { data: memberships },
    { data: leave },
    { data: unread },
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

  const pct = stats?.percentage ?? null;
  const below = stats?.below_threshold ?? false;

  return (
    <StudentShell
      profile={profile}
      current="/student"
      title={`Welcome, ${profile.full_name ?? "student"}`}
      subtitle="Today at a glance: your next class, attendance, notices and requests."
    >
      <div className="grid gap-4 md:grid-cols-2">
        {next ? (
          <NextClassCountdown
            name={next.classes?.name ?? "Class"}
            code={next.classes?.code ?? ""}
            room={next.room}
            start={next.start.toISOString()}
            end={next.end.toISOString()}
          />
        ) : (
          <Card title="Next class">
            <EmptyState title="No routine yet">
              Once your weekly routine is added, the next class and its
              countdown will show here.
            </EmptyState>
          </Card>
        )}

        <Card title="Attendance overview">
          {pct === null ? (
            <p className="text-sm text-slate-500">No sessions recorded yet.</p>
          ) : (
            <div className="flex items-center gap-5">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="#e8edf5"
                    strokeWidth="10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke={below ? "#dc2626" : "#0b4a8f"}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${(Math.min(pct, 100) / 100) * 264} 264`}
                  />
                </svg>
                <span
                  className={`absolute inset-0 flex items-center justify-center text-lg font-semibold ${
                    below ? "text-red-600" : "text-slate-900"
                  }`}
                >
                  {pct.toFixed(0)}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800">
                  {stats?.sessions_attended} of {stats?.sessions_held} sessions
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Exact: {pct.toFixed(2)}% · threshold 75%
                </p>
                {below ? (
                  <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    Below 75%. Attend the next sessions or submit leave.
                  </p>
                ) : (
                  <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                    You are above the attendance threshold.
                  </p>
                )}
              </div>
            </div>
          )}
          <Link
            href="/student/attendance"
            className="mt-3 inline-block text-xs font-medium text-[#0b4a8f] underline"
          >
            Mark attendance →
          </Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card title="Latest notices">
          {notices && notices.length > 0 ? (
            <ul className="space-y-2">
              {notices.map((n) => (
                <li key={n.id} className="text-sm">
                  {n.title}
                  <span className="block text-xs text-slate-500">
                    {new Date(n.published_at).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Nothing published yet.</p>
          )}
          <Link
            href="/student/notices"
            className="mt-3 inline-block text-xs font-medium text-[#0b4a8f] underline"
          >
            All notices →
          </Link>
        </Card>

        <Card title="Leave status">
          {leave ? (
            <p className="text-sm">
              {leave.from_date} → {leave.to_date}
              <span className="mt-1 block text-xs font-medium capitalize text-slate-600">
                {leave.status}
              </span>
            </p>
          ) : (
            <p className="text-sm text-slate-500">No leave requests.</p>
          )}
          <Link
            href="/student/leave"
            className="mt-3 inline-block text-xs font-medium text-[#0b4a8f] underline"
          >
            Submit leave →
          </Link>
        </Card>

        <Card title="Unread alerts">
          <p className="text-3xl font-semibold">{unread?.length ?? 0}</p>
          <Link
            href="/student/notifications"
            className="mt-3 inline-block text-xs font-medium text-[#0b4a8f] underline"
          >
            Open alerts →
          </Link>
        </Card>
      </div>

      <h2 className="mt-8 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        Your modules
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [
            "/student/routine",
            "Routine",
            "Weekly classes and reminders",
            "R",
            "bg-indigo-50 text-indigo-600",
          ],
          [
            "/student/quiz",
            "Quiz & exam",
            "Published quizzes and scores",
            "Q",
            "bg-violet-50 text-violet-600",
          ],
          [
            "/student/ema",
            "EMA support",
            "Real AI from your own record",
            "E",
            "bg-sky-50 text-sky-600",
          ],
          [
            "/student/map",
            "Campus map",
            "Buildings and opt-in location",
            "M",
            "bg-emerald-50 text-emerald-600",
          ],
          [
            "/student/results",
            "Results",
            "Published semester results",
            "G",
            "bg-amber-50 text-amber-600",
          ],
          [
            "/student/course-plan",
            "Course plan",
            "Semester course outline",
            "C",
            "bg-cyan-50 text-cyan-600",
          ],
          [
            "/student/leave",
            "Documents",
            "Official PDF leave and evidence",
            "D",
            "bg-rose-50 text-rose-600",
          ],
          [
            "/student/notifications",
            "Alerts",
            "Everything needing attention",
            "A",
            "bg-slate-100 text-slate-600",
          ],
        ].map(([href, label, line, letter, tone]) => (
          <Link
            key={href}
            href={href}
            className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-[#0b4a8f]/40 hover:shadow-[0_12px_24px_-12px_rgba(11,74,143,0.25)]"
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${tone}`}
            >
              {letter}
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-900">{label}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {line}
            </p>
            <span className="mt-2 inline-block text-xs font-medium text-[#0b4a8f] opacity-0 transition group-hover:opacity-100">
              Open →
            </span>
          </Link>
        ))}
      </div>
    </StudentShell>
  );
}
