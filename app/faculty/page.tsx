import { requireRole } from "@/lib/auth";
import { DashboardShell, ModuleCard } from "@/components/DashboardShell";

type ClassRow = {
  id: string;
  code: string;
  name: string;
  semester: string | null;
};

export default async function FacultyPage() {
  const { supabase, user, profile } = await requireRole("faculty");

  const { data: classes, error } = await supabase
    .from("classes")
    .select("id, code, name, semester")
    .eq("faculty_id", user.id)
    .order("code");

  const rows = (classes as ClassRow[] | null) ?? [];

  return (
    <DashboardShell
      profile={profile}
      title="Faculty console"
      subtitle="Open a session, publish a notice, review leave requests."
    >
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        My classes
      </h2>

      {error ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Could not load classes: {error.message}
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
          No class is assigned to you yet. An administrator assigns the faculty
          member in charge of a class.
        </p>
      ) : (
        <ul className="mt-3 grid gap-4 sm:grid-cols-2">
          {rows.map((c) => (
            <li
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <p className="text-sm font-semibold">{c.code}</p>
              <p className="mt-1 text-sm text-slate-600">{c.name}</p>
              <p className="mt-1 text-xs text-slate-400">
                {c.semester ?? "—"}
              </p>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Modules
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <ModuleCard
          title="Open an attendance session"
          owner="Fahim"
          description="Show the rotating code, watch the live list, close the session at the end."
        />
        <ModuleCard
          title="Publish a notice"
          owner="Siam"
          description="Write once, see who has read it, and follow up with the rest."
        />
        <ModuleCard
          title="Review leave requests"
          owner="Siam"
          description="Approve, reject or ask for more information, with a written note."
        />
        <ModuleCard
          title="At-risk students"
          owner="Kenza"
          description="Who is below 75% and how many sessions they must attend."
        />
      </div>
    </DashboardShell>
  );
}
