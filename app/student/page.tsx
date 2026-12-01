import { requireRole } from "@/lib/auth";
import { DashboardShell, ModuleCard } from "@/components/DashboardShell";

type Stats = {
  sessions_held: number;
  sessions_attended: number;
  percentage: number | null;
  below_threshold: boolean;
};

export default async function StudentPage() {
  const { supabase, user, profile } = await requireRole("student");

  const { data: stats, error: statsError } = await supabase
    .from("attendance_stats")
    .select("sessions_held, sessions_attended, percentage, below_threshold")
    .eq("student_id", user.id)
    .limit(1)
    .maybeSingle();

  const { data: notices } = await supabase
    .from("notices")
    .select("id, title, published_at")
    .order("published_at", { ascending: false })
    .limit(3);

  const row = (stats as Stats | null) ?? null;
  const pct = row?.percentage ?? null;
  const below = row?.below_threshold ?? false;

  return (
    <DashboardShell
      profile={profile}
      title="My dashboard"
      subtitle="Attendance, notices and everything waiting for you."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Attendance
          </p>

          {statsError ? (
            <p className="mt-3 text-sm text-slate-500">
              Not available yet. {statsError.message}
            </p>
          ) : pct === null ? (
            <p className="mt-3 text-sm text-slate-500">
              No sessions recorded yet.
            </p>
          ) : (
            <>
              <p
                className={`mt-2 text-3xl font-semibold ${
                  below ? "text-red-600" : "text-slate-900"
                }`}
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
                {row!.sessions_attended} of {row!.sessions_held} sessions
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Threshold: 75%
              </p>
              {below ? (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  You are below 75%. Attend the next sessions or submit a leave
                  request.
                </p>
              ) : null}
            </>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Latest notices
          </p>
          {notices && notices.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {notices.map((n) => (
                <li key={n.id} className="py-2">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(n.published_at).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Nothing published yet.</p>
          )}
        </div>
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Modules
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <ModuleCard
          title="Mark attendance"
          owner="Fahim"
          description="Enter the rotating code the teacher shows on screen. One record per session."
        />
        <ModuleCard
          title="Leave request"
          owner="Siam"
          description="Submit a leave request with a medical or official document attached."
        />
        <ModuleCard
          title="Ask EMA"
          owner="Kenza"
          description="Ask a question in plain language and get an answer taken from your own record."
        />
        <ModuleCard
          title="Activities"
          owner="Siam"
          description="Add a competition, workshop or event and attach the evidence."
        />
      </div>
    </DashboardShell>
  );
}
