import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { getFacultyClasses } from "@/lib/staff";

export default async function FacultyClassesPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);

  const students = classes.reduce((sum, klass) => sum + klass.students, 0);
  const sessions = classes.reduce((sum, klass) => sum + klass.sessions, 0);
  const open = classes.filter((klass) => klass.open_session).length;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Classes"
      subtitle="Every class you teach, its roster and the sessions it has held."
      current="/faculty/classes"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Classes" value={classes.length} />
        <Stat label="Students" value={students} />
        <Stat label="Sessions held" value={sessions} />
        <Stat
          label="Open now"
          value={open}
          tone={open > 0 ? "good" : "neutral"}
        />
      </div>

      {classes.length === 0 ? (
        <div className="mt-5">
          <Card title="No classes yet">
            <EmptyState title="An administrator has not assigned a class to you">
              Once a class is assigned, its roster, sessions and notices appear
              here. There is nothing you need to switch on.
            </EmptyState>
          </Card>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {classes.map((klass) => (
            <li key={klass.id}>
              <Link
                href={`/faculty/classes/${klass.id}`}
                className="group flex h-full flex-col rounded-xl border border-[#e5e7eb] bg-white p-5 transition hover:border-[#bfdbfe] hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1d4ed8]">
                      {klass.code}
                    </p>
                    <h2 className="mt-1 text-[15px] font-semibold leading-snug text-[#0f172a] group-hover:text-[#1d4ed8]">
                      {klass.name}
                    </h2>
                    <p className="mt-1 text-[11.5px] text-[#64748b]">
                      {klass.department ?? "Department not set"} ·{" "}
                      {klass.semester ?? "Semester not set"}
                    </p>
                  </div>
                  <div className="shrink-0">
                    {klass.open_session ? (
                      <Badge tone="good">Session open</Badge>
                    ) : !klass.is_active ? (
                      <Badge tone="neutral">Archived</Badge>
                    ) : (
                      <Badge tone="info">Active</Badge>
                    )}
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#f1f5f9] pt-3">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                      Students
                    </dt>
                    <dd className="tabular mt-0.5 text-[17px] font-semibold text-[#0f172a]">
                      {klass.students}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wider text-[#64748b]">
                      Sessions
                    </dt>
                    <dd className="tabular mt-0.5 text-[17px] font-semibold text-[#0f172a]">
                      {klass.sessions}
                    </dd>
                  </div>
                </dl>

                <span className="mt-4 text-[11.5px] font-medium text-[#1d4ed8]">
                  Open roster →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </StaffShell>
  );
}
