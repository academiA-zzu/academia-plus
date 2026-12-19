import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, Stat, compactField, label } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { AuditTable, type AuditRow } from "./AuditTable";

type Search = {
  action?: string;
  entity?: string;
  from?: string;
  to?: string;
  record?: string;
};

function isoOrEmpty(value: string | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * The audit trail.
 *
 * Every row is append-only by policy: there is no update or delete policy on the
 * table, so an entry can be added and read but never rewritten. Filters run on
 * the server so a large trail can be narrowed before it reaches the browser;
 * the visible page still allows quick client-side search inside the result.
 */
export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireRole("admin");

  const action = String(params.action ?? "").trim().slice(0, 40);
  const entity = String(params.entity ?? "").trim().slice(0, 60);
  const rawRecord = String(params.record ?? "").trim().slice(0, 80);
  // audit_log.entity_id is a uuid column, so PostgREST cannot compare it with
  // a LIKE pattern. Only a complete UUID is accepted as a record filter.
  const recordIsUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      rawRecord,
    );
  const record = recordIsUuid ? rawRecord : "";
  const recordProblem =
    rawRecord && !recordIsUuid
      ? "Record id must be a full UUID (for example 8d373686-7696-413b-ad51-4f73b263ec26)."
      : null;
  const from = isoOrEmpty(params.from);
  const to = isoOrEmpty(params.to);

  let query = supabase
    .from("audit_log")
    .select("id, actor_id, action, entity, entity_id, created_at, after");

  if (action) query = query.eq("action", action);
  if (entity) query = query.eq("entity", entity);
  if (rawRecord && !recordIsUuid) {
    // An invalid record filter must not silently fall back to the whole log;
    // return no rows and explain the expected format above the table.
    query = query.eq("entity_id", "00000000-0000-0000-0000-000000000000");
  } else if (record) {
    query = query.eq("entity_id", record);
  }
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lte("created_at", to);

  const { data, error } = await query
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

  // Distinct values for the dropdowns come from a wider sample, so narrowing
  // one filter does not hide the other options.
  const [{ data: entitySample }, { data: actionSample }] = await Promise.all([
    supabase.from("audit_log").select("entity").limit(1000),
    supabase.from("audit_log").select("action").limit(1000),
  ]);
  const entities = Array.from(
    new Set(((entitySample ?? []) as { entity: string }[]).map((r) => r.entity)),
  ).sort();
  const actions = Array.from(
    new Set(((actionSample ?? []) as { action: string }[]).map((r) => r.action)),
  ).sort();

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

  const exportQuery = new URLSearchParams({ dataset: "audit" });
  if (action) exportQuery.set("action", action);
  if (entity) exportQuery.set("entity", entity);
  if (record) exportQuery.set("record", record);
  if (from) exportQuery.set("from", from);
  if (to) exportQuery.set("to", to);

  const filtered = Boolean(action || entity || record || rawRecord || from || to);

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
        <Stat
          label="Entries shown"
          value={rows.length}
          hint={filtered ? "Matching server filters" : "Newest first (max 200)"}
        />
        <Stat label="Today in this view" value={todayCount} />
        <Stat
          label="Distinct tables"
          value={new Set(rows.map((row) => row.entity)).size}
        />
      </div>

      <div className="mt-5">
        <Card
          title="Log"
          action={
            <a
              href={`/api/admin/export?${exportQuery.toString()}`}
              className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[11.5px] font-medium text-[#475569] hover:bg-[#f8fafc]"
            >
              Download CSV
            </a>
          }
        >
          <form
            method="get"
            action="/admin/audit"
            className="mb-4 grid gap-3 border-b border-[#eef0f3] pb-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <div>
              <label className={label} htmlFor="audit-action">
                Action
              </label>
              <select
                id="audit-action"
                name="action"
                defaultValue={action}
                className={compactField}
              >
                <option value="">All actions</option>
                {actions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="audit-entity">
                Table
              </label>
              <select
                id="audit-entity"
                name="entity"
                defaultValue={entity}
                className={compactField}
              >
                <option value="">All tables</option>
                {entities.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="audit-record">
                Record UUID
              </label>
              <input
                id="audit-record"
                name="record"
                defaultValue={rawRecord}
                placeholder="Full record UUID"
                className={compactField}
              />
            </div>
            <div>
              <label className={label} htmlFor="audit-from">
                From (ISO)
              </label>
              <input
                id="audit-from"
                name="from"
                type="text"
                defaultValue={params.from ?? ""}
                placeholder="2026-12-01T00:00:00Z"
                className={compactField}
              />
            </div>
            <div>
              <label className={label} htmlFor="audit-to">
                To (ISO)
              </label>
              <input
                id="audit-to"
                name="to"
                type="text"
                defaultValue={params.to ?? ""}
                placeholder="2026-12-31T23:59:59Z"
                className={compactField}
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#1e40af]"
              >
                Filter
              </button>
              {filtered ? (
                <Link
                  href="/admin/audit"
                  className="rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12px] text-[#475569] hover:bg-[#f8fafc]"
                >
                  Reset
                </Link>
              ) : null}
            </div>
          </form>

          {recordProblem ? (
            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              {recordProblem}
            </p>
          ) : null}

          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              Could not read the audit log: {error.message}
            </p>
          ) : rows.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-[#64748b]">
              {filtered
                ? "No entry matches these server filters."
                : "Nothing has been recorded yet. Actions taken in the faculty and administration consoles appear here as they happen."}
            </p>
          ) : (
            <AuditTable rows={rows} />
          )}
        </Card>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
        The table has an insert policy for signed-in users and a read policy for
        administrators. There is deliberately no update or delete policy, so the
        database itself refuses to rewrite history. CSV exports include the same
        filtered rows and are themselves recorded in the audit trail.
      </p>
    </StaffShell>
  );
}
