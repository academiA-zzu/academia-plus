import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";

const DATASETS = [
  {
    id: "people",
    title: "People directory",
    detail:
      "Account metadata: name, email, role, student/staff number, department, university, active flag, created date. No phone.",
  },
  {
    id: "classes",
    title: "Classes",
    detail:
      "Class code, name, department, semester, teacher name/email, active flag, created date.",
  },
  {
    id: "rosters",
    title: "Class rosters",
    detail:
      "Class code/name, student metadata and join date. No identity or contact data beyond university email.",
  },
  {
    id: "attendance",
    title: "Attendance summary",
    detail:
      "Per class and student: sessions held, attended, percentage and below-75% flag. No raw device or IP data.",
  },
  {
    id: "leave",
    title: "Leave overview",
    detail:
      "Class, student metadata, leave type, dates, status and submission time. No reason, evidence or attachments.",
  },
  {
    id: "audit",
    title: "Audit trail",
    detail:
      "Append-only action history with actor, action, entity, record id and detail JSON. Supports from/to/action/entity filters.",
  },
] as const;

export default async function AdminExportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const params = await searchParams;
  const { supabase, profile } = await requireRole("admin");

  const { data: exportRows } = await supabase
    .from("audit_log")
    .select("id, actor_id, created_at, after")
    .eq("entity", "admin_exports")
    .eq("action", "export")
    .order("created_at", { ascending: false })
    .limit(15);

  const exports = (exportRows ?? []) as {
    id: number;
    actor_id: string | null;
    created_at: string;
    after: Record<string, unknown> | null;
  }[];
  const actorIds = Array.from(
    new Set(exports.map((row) => row.actor_id).filter(Boolean)),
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

  const auditQuery = new URLSearchParams({ dataset: "audit" });
  if (params.from) auditQuery.set("from", params.from);
  if (params.to) auditQuery.set("to", params.to);

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="CSV export centre"
      subtitle="Admin-only downloads of safe, metadata-only datasets. Every export is recorded in the audit trail."
      current="/admin/exports"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Available datasets" value={DATASETS.length} />
        <Stat
          label="Recent exports"
          value={exports.length}
          hint="Latest 15 in the audit trail"
        />
        <Stat
          label="Sensitive fields excluded"
          value="100%"
          tone="good"
          hint="No phone, identity document, leave reason or file path"
        />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {DATASETS.map((dataset) => (
          <Card key={dataset.id} title={dataset.title}>
            <p className="text-[11.5px] leading-relaxed text-[#475569]">
              {dataset.detail}
            </p>
            <a
              href={`/api/admin/export?dataset=${dataset.id}`}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-2 text-[11.5px] font-medium text-white hover:bg-[#1e40af]"
            >
              Download CSV
            </a>
          </Card>
        ))}
      </div>

      <div className="mt-5">
        <Card title="Audit export filters">
          <form
            method="get"
            action="/api/admin/export"
            className="flex flex-wrap items-end gap-3"
          >
            <input type="hidden" name="dataset" value="audit" />
            <div>
              <label
                htmlFor="audit-from"
                className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]"
              >
                From (ISO timestamp)
              </label>
              <input
                id="audit-from"
                name="from"
                type="text"
                defaultValue={params.from ?? ""}
                placeholder="2026-12-01T00:00:00Z"
                className="mt-1 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
            <div>
              <label
                htmlFor="audit-to"
                className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]"
              >
                To (ISO timestamp)
              </label>
              <input
                id="audit-to"
                name="to"
                type="text"
                defaultValue={params.to ?? ""}
                placeholder="2026-12-31T23:59:59Z"
                className="mt-1 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[12px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-[#e5e7eb] px-3.5 py-2 text-[12px] font-medium text-[#475569] hover:bg-[#f8fafc]"
            >
              Download filtered audit CSV
            </button>
          </form>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
            Leave both fields empty for the full trail. Filters are applied on
            the server before the CSV is generated.
            {params.from || params.to ? (
              <>
                {" "}
                <Link href={`/api/admin/export?${auditQuery.toString()}`} className="font-medium text-[#1d4ed8] hover:underline">
                  Download with current filter
                </Link>
                .
              </>
            ) : null}
          </p>
        </Card>
      </div>

      <div className="mt-5">
        <Card title="Recent export history">
          {exports.length === 0 ? (
            <p className="text-[12px] text-[#64748b]">
              No export has been downloaded yet. Each download writes an
              <code> admin_exports </code> row into the append-only audit trail.
            </p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {exports.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone="info">
                      {String(row.after?.dataset ?? "unknown")}
                    </Badge>
                    <span className="text-[11.5px] text-[#334155]">
                      {actorName(row.actor_id)} ·{" "}
                      {String(row.after?.row_count ?? 0)} rows
                    </span>
                  </div>
                  <span className="tabular text-[10.5px] text-[#64748b]">
                    {formatStamp(row.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
        Export files are generated on demand and never stored on the server.
        Spreadsheet formula injection is neutralised in every text cell. For
        database backup status and maintenance controls, open{" "}
        <Link href="/admin/system" className="font-medium text-[#1d4ed8] hover:underline">
          System health
        </Link>
        .
      </p>
    </StaffShell>
  );
}
