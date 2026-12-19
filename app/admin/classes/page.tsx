import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import {
  Badge,
  Card,
  EmptyState,
  Stat,
  compactField,
  field,
  label,
} from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { assignFaculty, createClass, toggleClassActive } from "../actions";

export default async function AdminClassesPage() {
  const { supabase, profile } = await requireRole("admin");

  const [{ data: classRows }, { data: facultyRows }] = await Promise.all([
    supabase
      .from("classes")
      .select(
        // The teacher is named through the explicit foreign key. Without the
        // hint PostgREST sees a second path to profiles (the attendance_stats
        // view) and refuses the embed as ambiguous, which silently emptied the
        // table.
        "id, code, name, department, semester, faculty_id, is_active, created_at, profiles!classes_faculty_id_fkey(full_name, email)",
      )
      .order("code"),
    supabase
      .from("profiles")
      .select("id, full_name, email, university")
      .eq("role", "faculty")
      .order("full_name"),
  ]);

  const classes = (classRows ?? []) as unknown as {
    id: string;
    code: string;
    name: string;
    department: string | null;
    semester: string | null;
    faculty_id: string | null;
    is_active: boolean;
    created_at: string;
    profiles: { full_name: string | null; email: string } | null;
  }[];
  const teachers = (facultyRows ?? []) as {
    id: string;
    full_name: string | null;
    email: string;
    university: string | null;
  }[];

  const ids = classes.map((klass) => klass.id);
  const [{ data: memberRows }, { data: sessionRows }, { data: statRows }] =
    await Promise.all([
      ids.length
        ? supabase.from("class_members").select("class_id").in("class_id", ids)
        : Promise.resolve({ data: [] as { class_id: string }[] }),
      ids.length
        ? supabase
            .from("sessions")
            .select("class_id, status")
            .in("class_id", ids)
        : Promise.resolve({
            data: [] as { class_id: string; status: string }[],
          }),
      ids.length
        ? supabase
            .from("attendance_stats")
            .select("class_id, below_threshold")
            .in("class_id", ids)
        : Promise.resolve({
            data: [] as { class_id: string; below_threshold: boolean }[],
          }),
    ]);

  const memberCount = new Map<string, number>();
  for (const row of (memberRows ?? []) as { class_id: string }[]) {
    memberCount.set(row.class_id, (memberCount.get(row.class_id) ?? 0) + 1);
  }
  const sessionCount = new Map<string, number>();
  const openSessionCount = new Map<string, number>();
  for (const row of (sessionRows ?? []) as {
    class_id: string;
    status: string;
  }[]) {
    sessionCount.set(row.class_id, (sessionCount.get(row.class_id) ?? 0) + 1);
    if (row.status === "open") {
      openSessionCount.set(
        row.class_id,
        (openSessionCount.get(row.class_id) ?? 0) + 1,
      );
    }
  }
  const atRiskCount = new Map<string, number>();
  for (const row of (statRows ?? []) as {
    class_id: string;
    below_threshold: boolean;
  }[]) {
    if (row.below_threshold) {
      atRiskCount.set(row.class_id, (atRiskCount.get(row.class_id) ?? 0) + 1);
    }
  }

  const assigned = classes.filter((klass) => klass.faculty_id).length;
  const unassigned = classes.length - assigned;
  const active = classes.filter((klass) => klass.is_active).length;
  const totalAtRisk = Array.from(atRiskCount.values()).reduce(
    (sum, value) => sum + value,
    0,
  );
  const totalOpen = Array.from(openSessionCount.values()).reduce(
    (sum, value) => sum + value,
    0,
  );

  function healthFor(klass: {
    id: string;
    faculty_id: string | null;
    is_active: boolean;
  }) {
    const members = memberCount.get(klass.id) ?? 0;
    const sessions = sessionCount.get(klass.id) ?? 0;
    const atRisk = atRiskCount.get(klass.id) ?? 0;
    if (!klass.is_active) return { tone: "neutral" as const, label: "Archived" };
    if (!klass.faculty_id) return { tone: "warn" as const, label: "No teacher" };
    if (members === 0) return { tone: "warn" as const, label: "No roster" };
    if (sessions === 0) return { tone: "warn" as const, label: "No sessions" };
    if (atRisk > 0) return { tone: "bad" as const, label: `${atRisk} at risk` };
    return { tone: "good" as const, label: "Healthy" };
  }

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Classes"
      subtitle="Create a class, put a teacher on it, and archive what has finished."
      current="/admin/classes"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Classes" value={classes.length} />
        <Stat label="Active" value={active} tone="good" />
        <Stat
          label="Without a teacher"
          value={unassigned}
          tone={unassigned > 0 ? "warn" : "neutral"}
        />
        <Stat label="Teachers available" value={teachers.length} />
        <Stat
          label={`At risk (< 75%)`}
          value={totalAtRisk}
          tone={totalAtRisk > 0 ? "bad" : "good"}
          hint={`${totalOpen} open session${totalOpen === 1 ? "" : "s"} now`}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card title="All classes" bodyClassName="overflow-x-auto">
          {classes.length === 0 ? (
            <EmptyState title="No class yet">
              Create the first one on the right. A class needs a code, a name
              and optionally a teacher.
            </EmptyState>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Class
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Teacher
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Size
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Health
                  </th>
                  <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    State
                  </th>
                </tr>
              </thead>
              <tbody>
                {classes.map((klass) => (
                  <tr
                    key={klass.id}
                    className="border-b border-[#f1f5f9] align-top last:border-0"
                  >
                    <td className="py-3 pr-3">
                      <Link
                        href={`/admin/classes/${klass.id}`}
                        className="tabular text-[11px] font-semibold text-[#1d4ed8] hover:underline"
                      >
                        {klass.code}
                      </Link>
                      <p className="text-[12.5px] font-medium text-[#1e293b]">
                        {klass.name}
                      </p>
                      <p className="text-[10.5px] text-[#64748b]">
                        {klass.department ?? "No department"} ·{" "}
                        {klass.semester ?? "No semester"}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <ActionForm
                        action={assignFaculty}
                        label="Save"
                        pendingLabel="…"
                        variant="quiet"
                        hidden={{ class_id: klass.id }}
                      >
                        <label
                          className="sr-only"
                          htmlFor={`faculty-${klass.id}`}
                        >
                          Teacher
                        </label>
                        <select
                          id={`faculty-${klass.id}`}
                          name="faculty_id"
                          defaultValue={klass.faculty_id ?? ""}
                          className={`${compactField} min-w-[190px]`}
                        >
                          <option value="">— No teacher —</option>
                          {teachers.map((teacher) => (
                            <option key={teacher.id} value={teacher.id}>
                              {teacher.full_name ?? teacher.email}
                              {teacher.university
                                ? ` · ${teacher.university}`
                                : ""}
                            </option>
                          ))}
                        </select>
                      </ActionForm>
                      <p className="mt-1 text-[10px] text-[#64748b]">
                        {klass.profiles?.full_name ??
                          (klass.faculty_id ? "Unknown" : "Unassigned")}
                      </p>
                    </td>
                    <td className="tabular py-3 pr-3 text-[11px] text-[#475569]">
                      {memberCount.get(klass.id) ?? 0} students
                      <span className="block text-[#64748b]">
                        {sessionCount.get(klass.id) ?? 0} sessions ·{" "}
                        {atRiskCount.get(klass.id) ?? 0} at risk
                      </span>
                      <Link
                        href={`/admin/classes/${klass.id}`}
                        className="mt-1 inline-block text-[10.5px] font-medium text-[#1d4ed8] hover:underline"
                      >
                        Manage roster →
                      </Link>
                    </td>
                    <td className="py-3 pr-3">
                      <Badge tone={healthFor(klass).tone}>
                        {healthFor(klass).label}
                      </Badge>
                      {(openSessionCount.get(klass.id) ?? 0) > 0 ? (
                        <p className="mt-1 text-[10px] text-[#1d4ed8]">
                          {openSessionCount.get(klass.id)} open session
                          {(openSessionCount.get(klass.id) ?? 0) === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex flex-col items-end gap-1.5">
                        {klass.is_active ? (
                          <Badge tone="good">Active</Badge>
                        ) : (
                          <Badge tone="neutral">Archived</Badge>
                        )}
                        <ActionButton
                          action={toggleClassActive}
                          label={klass.is_active ? "Archive" : "Restore"}
                          hidden={{
                            class_id: klass.id,
                            is_active: klass.is_active ? "false" : "true",
                          }}
                          confirm={
                            klass.is_active
                              ? `Archive ${klass.code}? Students keep their records.`
                              : undefined
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Create a class">
            <ActionForm
              action={createClass}
              label="Create class"
              pendingLabel="Creating…"
            >
              <label className={label} htmlFor="class-code">
                Code
              </label>
              <input
                id="class-code"
                name="code"
                required
                placeholder="SE-2024-02"
                className={field}
              />

              <label className={`${label} mt-3`} htmlFor="class-name">
                Name
              </label>
              <input
                id="class-name"
                name="name"
                required
                placeholder="Software Engineering 2024 Batch 2"
                className={field}
              />

              <label className={`${label} mt-3`} htmlFor="class-department">
                Department
              </label>
              <input
                id="class-department"
                name="department"
                placeholder="School of Computer and Artificial Intelligence"
                className={field}
              />

              <label className={`${label} mt-3`} htmlFor="class-semester">
                Semester
              </label>
              <input
                id="class-semester"
                name="semester"
                placeholder="2026-Fall"
                className={field}
              />

              <label className={`${label} mt-3`} htmlFor="class-teacher">
                Teacher
              </label>
              <select id="class-teacher" name="faculty_id" className={field}>
                <option value="">— Assign later —</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name ?? teacher.email}
                  </option>
                ))}
              </select>
            </ActionForm>
          </Card>

          <Card title="How assignment works">
            <p className="text-[11.5px] leading-relaxed text-[#64748b]">
              A class belongs to one teacher. That teacher can then open
              sessions, publish notices, review leave and mark attendance for
              it. The database enforces this too: a teacher cannot read a class
              they do not own, even by typing its address.
            </p>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
