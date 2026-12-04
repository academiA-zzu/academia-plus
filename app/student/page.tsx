import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { NextClassCountdown } from "@/components/NextClassCountdown";
import { nextClass, type ScheduleRow } from "@/lib/student";
import { ZZU_UNIVERSITY, zzuSchedule } from "@/lib/zzu-data";

export default async function StudentPage() {
  const { supabase, user, profile } = await requireRole("student");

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

        <Card title="Attendance">
          {pct === null ? (
            <p className="text-sm text-slate-500">No sessions recorded yet.</p>
          ) : (
            <>
              <p
                className={`text-3xl font-semibold ${below ? "text-red-600" : "text-slate-900"}`}
              >
                {pct.toFixed(2)}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full ${below ? "bg-red-500" : "bg-[#0b4a8f]"}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {stats?.sessions_attended} of {stats?.sessions_held} sessions ·
                threshold 75%
              </p>
              {below ? (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  Below 75%. Attend the next sessions or submit a leave request.
                </p>
              ) : null}
            </>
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

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["/student/routine", "Routine", "Weekly classes and reminders"],
          ["/student/quiz", "Quiz & exam", "Published quizzes and scores"],
          ["/student/ema", "EMA support", "Ask about your own record"],
          ["/student/map", "Campus map", "Buildings and opt-in location"],
          ["/student/results", "Results", "Published semester results"],
          ["/student/course-plan", "Course plan", "Semester course outline"],
          ["/student/leave", "Documents", "Medical and official uploads"],
          ["/student/notifications", "Alerts", "Everything needing attention"],
        ].map(([href, label, line]) => (
          <Link
            key={href}
            href={href}
            className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#0b4a8f]"
          >
            <p className="text-sm font-semibold">{label}</p>
            <p className="mt-1 text-xs text-slate-500">{line}</p>
          </Link>
        ))}
      </div>
    </StudentShell>
  );
}
