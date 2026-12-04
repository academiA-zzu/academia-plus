import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { AttendanceForm } from "./AttendanceForm";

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

  return (
    <StudentShell
      profile={profile}
      current="/student/attendance"
      title="Attendance"
      subtitle="Mark today's class and keep your own record above 75%."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Mark attendance">
          <AttendanceForm />
        </Card>

        <Card title="Your percentage">
          {pct === null ? (
            <EmptyState title="No sessions yet">
              Your percentage appears after the first recorded class.
            </EmptyState>
          ) : (
            <>
              <p
                className={`text-4xl font-semibold ${below ? "text-red-600" : "text-slate-900"}`}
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
        </Card>
      </div>

      <div className="mt-6">
        <Card title="History">
          {!history || history.length === 0 ? (
            <EmptyState title="Nothing recorded yet">
              Each class you mark will appear here with its verification state.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {history.map((row) => {
                const session = row.sessions as unknown as {
                  session_date: string;
                  topic: string | null;
                  classes: { code: string; name: string } | null;
                } | null;
                return (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">
                        {session?.classes?.code ?? "Class"} ·{" "}
                        {session?.topic ?? "Session"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {session?.session_date} ·{" "}
                        {new Date(row.marked_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        row.location_state === "verified"
                          ? "bg-emerald-50 text-emerald-700"
                          : row.location_state === "outside"
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {row.location_state === "verified"
                        ? "Verified"
                        : row.location_state === "outside"
                          ? `Outside${row.distance_metres ? ` · ${row.distance_metres} m` : ""}`
                          : row.status}
                    </span>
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
