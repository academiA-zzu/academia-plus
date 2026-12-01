import { requireRole } from "@/lib/auth";
import { DashboardShell, ModuleCard } from "@/components/DashboardShell";

type PersonRow = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
};

export default async function AdminPage() {
  const { supabase, profile } = await requireRole("admin");

  const { data: people, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .order("role")
    .limit(20);

  const rows = (people as PersonRow[] | null) ?? [];

  return (
    <DashboardShell
      profile={profile}
      title="Administrator console"
      subtitle="People, classes and the audit trail in one place."
    >
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        People
      </h2>

      {error ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Could not load people: {error.message}
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2">{p.full_name ?? "—"}</td>
                  <td className="px-4 py-2 text-slate-600">{p.email}</td>
                  <td className="px-4 py-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {p.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Modules
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <ModuleCard
          title="Users and roles"
          owner="NK"
          description="Promote a student to faculty, deactivate an account, reset a password."
        />
        <ModuleCard
          title="Classes"
          owner="NK"
          description="Create a class, assign the faculty member in charge, enrol students."
        />
        <ModuleCard
          title="Audit log"
          owner="NK"
          description="Every sensitive change, who made it and when. Append-only."
        />
        <ModuleCard
          title="Overview"
          owner="Akib"
          description="How many students, classes and open sessions the campus has today."
        />
      </div>
    </DashboardShell>
  );
}
