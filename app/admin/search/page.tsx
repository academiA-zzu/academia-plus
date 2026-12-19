import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import {
  Badge,
  Card,
  EmptyState,
  Stat,
  compactField,
  label,
} from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";

function searchPattern(value: string) {
  return value
    .trim()
    .replace(/[,()%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

export default async function AdminSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = String(params.q ?? "").trim().slice(0, 80);
  const { supabase, profile } = await requireRole("admin");

  const needle = searchPattern(q);
  const pattern = `%${needle}%`;

  let people: {
    id: string;
    full_name: string | null;
    email: string;
    role: string;
    student_no: string | null;
    staff_no: string | null;
    department: string | null;
    university: string | null;
    is_active: boolean;
  }[] = [];
  let classes: {
    id: string;
    code: string;
    name: string;
    department: string | null;
    semester: string | null;
    is_active: boolean;
  }[] = [];
  let recentAudit: {
    id: string;
    action: string;
    entity: string;
    entity_id: string | null;
    created_at: string;
  }[] = [];
  let auditCount = 0;

  if (needle) {
    const [peopleResult, classResult, auditResult, auditCountResult] =
      await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, full_name, email, role, student_no, staff_no, department, university, is_active",
          )
          .or(
            [
              `full_name.ilike.${pattern}`,
              `email.ilike.${pattern}`,
              `student_no.ilike.${pattern}`,
              `staff_no.ilike.${pattern}`,
              `department.ilike.${pattern}`,
              `university.ilike.${pattern}`,
            ].join(","),
          )
          .order("full_name")
          .limit(25),
        supabase
          .from("classes")
          .select("id, code, name, department, semester, is_active")
          .or(
            [
              `code.ilike.${pattern}`,
              `name.ilike.${pattern}`,
              `department.ilike.${pattern}`,
              `semester.ilike.${pattern}`,
            ].join(","),
          )
          .order("code")
          .limit(25),
        supabase
          .from("audit_log")
          .select("id, action, entity, entity_id, created_at")
          .or([`entity.ilike.${pattern}`, `action.ilike.${pattern}`].join(","))
          .order("created_at", { ascending: false })
          .limit(15),
        supabase
          .from("audit_log")
          .select("id", { count: "exact", head: true })
          .or([`entity.ilike.${pattern}`, `action.ilike.${pattern}`].join(",")),
      ]);
    people = (peopleResult.data ?? []) as typeof people;
    classes = (classResult.data ?? []) as typeof classes;
    recentAudit = (auditResult.data ?? []) as typeof recentAudit;
    auditCount = auditCountResult.count ?? 0;
  }

  const lowered = q.toLowerCase();
  const pages = q
    ? adminLinks.filter((link) =>
        link.label.toLowerCase().includes(lowered),
      )
    : [];
  const totalMatches =
    people.length + classes.length + recentAudit.length + pages.length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Global search"
      subtitle="Search accounts, classes, audit activity and admin screens from one query. Results never include phone numbers or identity documents."
      current="/admin/search"
      badge="Administrator"
    >
      <Card title="Search the administration console">
        <form
          method="get"
          action="/admin/search"
          className="flex flex-wrap items-end gap-3"
        >
          <div className="min-w-[240px] flex-1">
            <label className={label} htmlFor="admin-global-search">
              Search term
            </label>
            <input
              id="admin-global-search"
              name="q"
              defaultValue={q}
              placeholder="Name, email, roll/staff number, class code, department, action…"
              className={compactField}
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#1e40af]"
          >
            Search
          </button>
          {q ? (
            <Link
              href="/admin/search"
              className="rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12px] text-[#475569] hover:bg-[#f8fafc]"
            >
              Clear
            </Link>
          ) : null}
        </form>
      </Card>

      {!needle ? (
        <div className="mt-5">
          <EmptyState title="Type a search term">
            Search across people, classes, audit actions and administration
            screens. The query runs on the server; nothing is searched in the
            browser.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Total matches shown" value={totalMatches} />
            <Stat label="People" value={people.length} tone="info" />
            <Stat label="Classes" value={classes.length} />
            <Stat label="Audit entries" value={auditCount} hint="Newest 15 shown" />
          </div>

          <div className="mt-5 space-y-5">
            {pages.length > 0 ? (
              <Card title="Administration screens">
                <ul className="flex flex-wrap gap-2">
                  {pages.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-flex rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-3 py-1.5 text-[11.5px] font-medium text-[#1d4ed8] hover:bg-[#dbeafe]"
                      >
                        {link.label} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            <Card title={`People (${people.length})`} bodyClassName="overflow-x-auto">
              {people.length === 0 ? (
                <p className="text-[12px] text-[#64748b]">
                  No account matches “{q}”.
                </p>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e5e7eb]">
                      {["Person", "Role", "ID", "University", "Status"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((person) => (
                      <tr
                        key={person.id}
                        className="border-b border-[#f1f5f9] align-top last:border-0"
                      >
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/admin/people/${person.id}`}
                            className="text-[12px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                          >
                            {person.full_name ?? "Unnamed"}
                          </Link>
                          <p className="text-[10.5px] text-[#64748b]">
                            {person.email}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge
                            tone={person.role === "admin" ? "info" : "neutral"}
                          >
                            {person.role}
                          </Badge>
                        </td>
                        <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                          {person.student_no ?? person.staff_no ?? "—"}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-[#475569]">
                          {person.university ?? "—"}
                        </td>
                        <td className="py-2.5">
                          {person.is_active ? (
                            <Badge tone="good">Active</Badge>
                          ) : (
                            <Badge tone="warn">Disabled</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            <Card title={`Classes (${classes.length})`} bodyClassName="overflow-x-auto">
              {classes.length === 0 ? (
                <p className="text-[12px] text-[#64748b]">
                  No class matches “{q}”.
                </p>
              ) : (
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e5e7eb]">
                      {["Class", "Department", "Semester", "State"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {classes.map((klass) => (
                      <tr
                        key={klass.id}
                        className="border-b border-[#f1f5f9] align-top last:border-0"
                      >
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/admin/classes/${klass.id}`}
                            className="text-[12px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                          >
                            {klass.code} · {klass.name}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-[#475569]">
                          {klass.department ?? "—"}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-[#475569]">
                          {klass.semester ?? "—"}
                        </td>
                        <td className="py-2.5">
                          {klass.is_active ? (
                            <Badge tone="good">Active</Badge>
                          ) : (
                            <Badge tone="neutral">Archived</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            <Card title={`Audit activity (${auditCount})`}>
              {recentAudit.length === 0 ? (
                <p className="text-[12px] text-[#64748b]">
                  No audit entry matches “{q}”.
                </p>
              ) : (
                <ul className="divide-y divide-[#f1f5f9]">
                  {recentAudit.map((row) => (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <p className="text-[11.5px] text-[#334155]">
                        <Badge
                          tone={
                            row.action === "create"
                              ? "good"
                              : row.action === "delete"
                                ? "bad"
                                : "info"
                          }
                        >
                          {row.action}
                        </Badge>{" "}
                        <span className="tabular">{row.entity}</span>
                        {row.entity_id ? (
                          <span className="text-[#64748b]"> · {row.entity_id}</span>
                        ) : null}
                      </p>
                      <span className="tabular text-[10.5px] text-[#64748b]">
                        {formatStamp(row.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href={
                  recentAudit.find((row) => row.entity_id)
                    ? `/admin/audit?record=${encodeURIComponent(
                        recentAudit.find((row) => row.entity_id)!.entity_id!,
                      )}`
                    : "/admin/audit"
                }
                className="mt-3 inline-block text-[11px] font-medium text-[#1d4ed8] hover:underline"
              >
                Open audit trail{recentAudit.some((row) => row.entity_id) ? " for the newest matching record" : ""} →
              </Link>
            </Card>
          </div>
        </>
      )}
    </StaffShell>
  );
}
