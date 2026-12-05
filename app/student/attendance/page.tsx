import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { AttendanceRing } from "@/components/AttendanceRing";
import { AttendanceForm } from "./AttendanceForm";
import { formatChina } from "@/lib/student";

export default async function AttendancePage() {
  const { supabase, user, profile } = await requireRole("student");

  const [{ data: stats }, { data: history }] = await Promise.all([
    supabase
      .from("attendance_stats")
      .select("sessions_held, sessions_attended, percentage, below_threshold")
      .eq("student_id", user.id)
      .maybeSingle(),
    supabase
      .from("attendance")
      .select(
        "id, status, marked_at, location_state, distance_metres, sessions(session_date, topic, classes(code, name))",
      )
      .eq("student_id", user.id)
      .order("marked_at", { ascending: false })
      .limit(30),
  ]);

  const pct = stats?.percentage ?? null;
  const below = stats?.below_threshold ?? false;
  const missed = (stats?.sessions_held ?? 0) - (stats?.sessions_attended ?? 0);

  return (
    <StudentShell
      profile={profile}
      current="/student/attendance"
      title="Attendance"
      subtitle="Mark today's class with the rotating code, and keep your own record above 75%."
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card title="Mark today's class">
          <AttendanceForm />
        </Card>

        <div className="space-y-4">
          <Card title="Your record">
            {pct === null ? (
              <EmptyState title="No sessions yet">
                Your percentage appears after the first recorded class.
              </EmptyState>
            ) : (
              <>
                <div className="flex items-center gap-5">
                  <AttendanceRing percentage={pct} below={below} size={120} />
                  <div>
                    <p className="display text-[15px] font-semibold text-[#14253d]">
                      {below ? "Below the threshold" : "Above the threshold"}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#7b8492]">
                      {stats?.sessions_attended} attended · {missed} missed ·{" "}
                      {stats?.sessions_held} held
                    </p>
                    <div className="mt-2">
                      {below ? (
                        <Badge tone="bad">Action needed</Badge>
                      ) : (
                        <Badge tone="good">Exam eligible</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-[#e6e1d6] bg-[#faf8f3] px-3.5 py-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#9a9181]">
                    <span>0%</span>
                    <span className="text-[#b0842c]">75% required</span>
                    <span>100%</span>
                  </div>
                  <div className="relative mt-1.5 h-2 rounded-full bg-[#eeeae1]">
                    <div
                      className={`h-2 rounded-full ${
                        below ? "bg-red-500" : "bg-[#0b3f73]"
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                    <span
                      aria-hidden
                      className="absolute -top-1 h-4 w-[2px] rounded bg-[#b0842c]"
                      style={{ left: "75%" }}
                    />
                  </div>
                </div>
                {below ? (
                  <p className="mt-3 text-[11.5px] leading-relaxed text-[#8a5a1f]">
                    Attend the next sessions or submit a leave request with a
                    PDF medical note.
                  </p>
                ) : null}
              </>
            )}
          </Card>

          <Card title="How marking works">
            <ol className="space-y-3">
              {[
                "Your teacher shows a 6-digit code that changes every 30 seconds.",
                "The code confirms you are in the right session.",
                "Your location is read once, to check the 150 m classroom geofence.",
                "Outside the fence is flagged for the teacher, never rejected silently.",
              ].map((line, index) => (
                <li key={line} className="flex gap-3">
                  <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d8cdb6] text-[10px] font-semibold text-[#9a7d3d]">
                    {index + 1}
                  </span>
                  <span className="text-[12px] leading-relaxed text-[#66707d]">
                    {line}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <div className="mt-4">
        <Card
          title="History"
          action={
            <span className="text-[10.5px] text-[#9a9181]">
              Last 30 records
            </span>
          }
        >
          {!history || history.length === 0 ? (
            <EmptyState title="Nothing recorded yet">
              Each class you mark will appear here with its verification state.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#f0ece3]">
              {history.map((row) => {
                const session = row.sessions as unknown as {
                  session_date: string;
                  topic: string | null;
                  classes: { code: string; name: string } | null;
                } | null;
                const tone =
                  row.location_state === "verified"
                    ? "good"
                    : row.location_state === "outside"
                      ? "bad"
                      : "neutral";
                const label =
                  row.location_state === "verified"
                    ? "Verified"
                    : row.location_state === "outside"
                      ? `Outside${row.distance_metres ? ` · ${row.distance_metres} m` : ""}`
                      : row.status;
                return (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-[#26364c]">
                        {session?.classes?.code ?? "Class"} ·{" "}
                        {session?.topic ?? "Session"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9a9181]">
                        {session?.session_date} ·{" "}
                        {formatChina(row.marked_at, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <Badge tone={tone}>{label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </StudentShell>
  );
}
