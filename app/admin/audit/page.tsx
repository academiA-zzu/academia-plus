import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { AuditTable, type AuditRow } from "./AuditTable";

/**
 * The audit trail.
 *
 * Every row is append-only by policy: there is no update or delete policy on the
 * table, so an entry can be added and read but never rewritten. The page shows
 * the last 200 entries and filters them in the browser.
 */
export default async function AdminAuditPage() {
  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, created_at, after")
    .order("created_at", { ascending: false })
    .limit(200);

  const entries = (data ?? []) as {
    id: string;
    actor_id: string | null;
    action: string;
    entity: string;
    entity_id: string | null;
    created_at: string;
    after: Record<string, unknown> | null;
  }[];

  const actorIds = Array.from(
    new Set(entries.map((row) => row.actor_id).filter(Boolean)),
  ) as string[];

  const { data: actors } = actorIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", actorIds)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };

  const rows: AuditRow[] = entries.map((row) => {
    const actor = (actors ?? []).find((person) => person.id === row.actor_id);
    return {
      id: row.id,
      created_at: row.created_at,
      action: row.action,
      entity: row.entity,
      entity_id: row.entity_id,
      actor: actor?.full_name ?? actor?.email ?? "System",
      after: row.after,
    };
  });

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const todayCount = entries.filter((row) =>
    row.created_at.startsWith(today),
  ).length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Audit trail"
      subtitle="Who changed what, in order. Entries cannot be edited or deleted from the interface."
      current="/admin/audit"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Entries shown" value={rows.length} hint="Newest first" />
        <Stat label="Today" value={todayCount} />
        <Stat
          label="Distinct tables"
          value={new Set(rows.map((row) => row.entity)).size}
        />
      </div>

      <div className="mt-5">
        <Card title="Log">
          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              Could not read the audit log: {error.message}
            </p>
          ) : rows.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-[#64748b]">
              Nothing has been recorded yet. Actions taken in the faculty and
              administration consoles appear here as they happen.
            </p>
          ) : (
            <AuditTable rows={rows} />
          )}
        </Card>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
        The table has an insert policy for signed-in users and a read policy for
        administrators. There is deliberately no update or delete policy, so the
        database itself refuses to rewrite history.
      </p>
    </StaffShell>
  );
}
