import Link from "next/link";
import { ResetDemo } from "./reset/ResetDemo";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";

async function count(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  table: string,
  filter?: { column: string; value: string },
) {
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) query = query.eq(filter.column, filter.value);
  const { count: total, error } = await query;
  return error ? 0 : (total ?? 0);
}

export default async function AdminPage() {
  const { supabase, profile } = await requireRole("admin");

  const [
    people,
    students,
    faculty,
    admins,
    classes,
    sessions,
    pendingLeave,
    recentAudit,
  ] = await Promise.all([
    count(supabase, "profiles"),
    count(supabase, "profiles", { column: "role", value: "student" }),
    count(supabase, "profiles", { column: "role", value: "faculty" }),
    count(supabase, "profiles", { column: "role", value: "admin" }),
    count(supabase, "classes"),
    count(supabase, "sessions"),
    count(supabase, "leave_requests", { column: "status", value: "pending" }),
    supabase
      .from("audit_log")
      .select("id, actor_id, action, entity, entity_id, created_at, after")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const audit = (recentAudit.data ?? []) as {
    id: string;
    actor_id: string | null;
    action: string;
    entity: string;
    entity_id: string | null;
    created_at: string;
    after: Record<string, unknown> | null;
  }[];

  const actorIds = Array.from(
    new Set(audit.map((row) => row.actor_id).filter(Boolean)),
  ) as string[];

  const { data: actors } = actorIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", actorIds)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };

  const actorName = (id: string | null) => {
    if (!id) return "System";
    const actor = (actors ?? []).find((row) => row.id === id);
    return actor?.full_name ?? actor?.email ?? "Unknown";
  };

  const { data: universityRows } = await supabase
    .from("profiles")
    .select("university, role");

  const byUniversity = new Map<
    string,
    { total: number; students: number; staff: number }
  >();
  for (const row of (universityRows ?? []) as {
    university: string | null;
    role: string;
  }[]) {
    if (!row.university) continue;
    const entry = byUniversity.get(row.university) ?? {
      total: 0,
      students: 0,
      staff: 0,
    };
    entry.total += 1;
    if (row.role === "student") entry.students += 1;
    else entry.staff += 1;
    byUniversity.set(row.university, entry);
  }
  const universities = Array.from(byUniversity.entries()).sort(
    (a, b) => b[1].total - a[1].total,
  );

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Overview"
      subtitle="The whole campus in one screen: accounts, classes, sessions and the audit trail."
      current="/admin"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="People"
          value={people}
          hint={`${students} students · ${faculty} faculty · ${admins} admins`}
        />
        <Stat label="Classes" value={classes} hint="Across the campus" />
        <Stat
          label="Sessions"
          value={sessions}
          hint="All attendance sessions"
        />
        <Stat
          label="Leave pending"
          value={pendingLeave}
          tone={pendingLeave > 0 ? "warn" : "good"}
          hint="Waiting for a teacher"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Recent activity"
          action={
            <Link
              href="/admin/audit"
              className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
            >
              Full trail
            </Link>
          }
        >
          {audit.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-[#64748b]">
              The audit trail is empty. Every staff action — a role change, a
              published notice, a closed session — is appended here and cannot
              be edited or deleted.
            </p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {audit.map((row) => (
                <li
                  key={row.id}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[12px] text-[#1e293b]">
                      <span className="font-medium">
                        {actorName(row.actor_id)}
                      </span>{" "}
                      <span className="text-[#64748b]">{row.action}</span>{" "}
                      <span className="tabular text-[11px] text-[#475569]">
                        {row.entity}
                      </span>
                    </p>
                    <p className="tabular mt-0.5 text-[10.5px] text-[#64748b]">
                      {formatStamp(row.created_at)}
                    </p>
                  </div>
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
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card
            title="Accounts by university"
            action={
              <Link
                href="/admin/universities"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                All ten
              </Link>
            }
          >
            {universities.length === 0 ? (
              <p className="text-[12px] leading-relaxed text-[#64748b]">
                No account has a university yet.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {universities.slice(0, 6).map(([name, entry]) => {
                  const width = Math.max(
                    6,
                    Math.round((entry.total / people) * 100),
                  );
                  return (
                    <li key={name}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-[11.5px] text-[#334155]">
                          {name}
                        </p>
                        <span className="tabular text-[11px] font-semibold text-[#475569]">
                          {entry.total}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f7]">
                        <div
                          className="h-full rounded-full bg-[#1d4ed8]"
                          style={{ width: `${Math.min(100, width)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="Quick actions">
            <ul className="space-y-1.5 text-[12px]">
              {[
                ["/admin/people", "Manage people and roles"],
                ["/admin/classes", "Create or reassign a class"],
                ["/admin/universities", "Tenants and their accounts"],
                ["/admin/audit", "Read the audit trail"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[#334155] transition hover:bg-[#f8fafc] hover:text-[#1d4ed8]"
                  >
                    {label}
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-[#475569]">
        Counts are exact row counts from the database, not estimates. The audit
        log has no update or delete policy, so a row cannot be rewritten after
        it is written.
      </p>
      <div className="mt-5">
        <ResetDemo />
      </div>
    </StaffShell>
  );
}
