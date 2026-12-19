import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { aiConfigured } from "@/lib/ai";
import { setMaintenanceMode } from "./actions";

async function count(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  table: string,
) {
  const { count: total, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true });
  return { total: error ? null : (total ?? 0), error: error?.message ?? null };
}

export default async function AdminSystemPage() {
  const { supabase, profile } = await requireRole("admin");

  const [
    people,
    classes,
    sessions,
    attendance,
    audit,
    latestAudit,
    latestExport,
    settingsResult,
    settings,
  ] = await Promise.all([
    count(supabase, "profiles"),
    count(supabase, "classes"),
    count(supabase, "sessions"),
    count(supabase, "attendance"),
    count(supabase, "audit_log"),
    supabase
      .from("audit_log")
      .select("created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("audit_log")
      .select("created_at, after")
      .eq("entity", "admin_exports")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("platform_settings")
      .select("maintenance_mode, maintenance_message, updated_at")
      .eq("id", true)
      .maybeSingle(),
    supabase
      .from("university_settings")
      .select("university_slug", { count: "exact", head: true }),
  ]);

  const platform = settingsResult.data as {
    maintenance_mode: boolean;
    maintenance_message: string;
    updated_at: string;
  } | null;
  const maintenanceReady = !settingsResult.error && Boolean(platform);
  const maintenanceOn = Boolean(platform?.maintenance_mode);

  const latestAuditRow = latestAudit.data as { created_at: string } | null;
  const latestExportRow = latestExport.data as {
    created_at: string;
    after: Record<string, unknown> | null;
  } | null;

  const flags = [
    {
      name: "Supabase URL and anon key",
      ok: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      ),
      detail: "Required for sign-in and RLS-scoped reads.",
    },
    {
      name: "Service role key (server only)",
      ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      detail: "Used only after an admin check for account creation and lockouts.",
    },
    {
      name: "AI provider key (server only)",
      ok: aiConfigured(),
      detail: "EMA and AI features fall back to rules when missing.",
    },
  ];

  const tableCounts = [
    ["Profiles", people],
    ["Classes", classes],
    ["Sessions", sessions],
    ["Attendance rows", attendance],
    ["Audit entries", audit],
  ] as const;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="System health"
      subtitle="Migration state, runtime configuration, maintenance mode and export/backup status. Secrets are never displayed."
      current="/admin/system"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Maintenance mode"
          value={maintenanceOn ? "ON" : "Off"}
          tone={maintenanceOn ? "warn" : "good"}
          hint={
            maintenanceReady
              ? "Enforced by middleware for non-admins"
              : "Migration not applied"
          }
        />
        <Stat
          label="Runtime checks"
          value={`${flags.filter((flag) => flag.ok).length}/${flags.length}`}
          tone={
            flags.every((flag) => flag.ok)
              ? "good"
              : flags[0].ok
                ? "warn"
                : "bad"
          }
          hint="Required config present"
        />
        <Stat
          label="Tenant settings rows"
          value={settings.count ?? 0}
          hint={
            settings.error ? "university_settings missing" : "Saved custom settings"
          }
        />
        <Stat
          label="Audit trail updated"
          value={latestAuditRow ? formatStamp(latestAuditRow.created_at) : "—"}
          hint="Latest recorded action"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card title="Maintenance mode">
            {!maintenanceReady ? (
              <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
                Maintenance controls are not enabled yet. Run{" "}
                <code>db/admin-operations.sql</code> in the Supabase SQL Editor
                after <code>db/identity-access-correction.sql</code>, then reload
                this page. ({settingsResult.error?.message ?? "platform_settings missing"})
              </p>
            ) : null}
            <p className="mb-3 text-[11.5px] leading-relaxed text-[#475569]">
              While maintenance is on, signed-in students and faculty are
              redirected to <code>/maintenance</code> with the message below.
              Administrators stay on the console. Existing sessions are not
              signed out; they resume when maintenance ends.
            </p>
            <ActionForm
              action={setMaintenanceMode}
              label={maintenanceOn ? "Update maintenance message" : "Turn maintenance on"}
              pendingLabel="Saving…"
              variant="quiet"
            >
              <label className={label} htmlFor="maintenance-message">
                Maintenance message
              </label>
              <textarea
                id="maintenance-message"
                name="maintenance_message"
                rows={3}
                maxLength={500}
                required
                defaultValue={
                  platform?.maintenance_message ||
                  "AcademiA+ is briefly unavailable for maintenance. Please check back soon."
                }
                className={field}
              />
              {maintenanceOn ? (
                <label className="mt-3 flex items-center gap-2 text-[12px] text-[#475569]">
                  <input type="checkbox" name="maintenance_mode" value="on" />
                  Keep maintenance mode on
                </label>
              ) : (
                <label className="mt-3 flex items-center gap-2 text-[12px] text-[#475569]">
                  <input type="checkbox" name="maintenance_mode" value="on" />
                  Turn maintenance mode on
                </label>
              )}
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
                {maintenanceOn
                  ? "Uncheck the box and save to turn maintenance off immediately."
                  : "Leave the box unchecked and save to update only the message."}
                {platform?.updated_at
                  ? ` Last changed ${formatStamp(platform.updated_at)}.`
                  : ""}
              </p>
            </ActionForm>
            <Link
              href="/maintenance"
              className="mt-3 inline-block text-[11px] font-medium text-[#1d4ed8] hover:underline"
            >
              Preview the maintenance page →
            </Link>
          </Card>

          <Card title="Core tables">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {tableCounts.map(([name, entry]) => (
                <div
                  key={name}
                  className="rounded-lg border border-[#eef0f3] bg-[#f8fafc] px-3 py-2.5"
                >
                  <p className="text-[10px] uppercase tracking-wider text-[#64748b]">
                    {name}
                  </p>
                  <p className="tabular mt-0.5 text-[16px] font-semibold text-[#0f172a]">
                    {entry.total === null ? "—" : entry.total}
                  </p>
                  {entry.error ? (
                    <p className="mt-0.5 text-[9.5px] text-amber-800">
                      {entry.error}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card title="Runtime configuration">
            <ul className="divide-y divide-[#f1f5f9]">
              {flags.map((flag) => (
                <li
                  key={flag.name}
                  className="flex flex-wrap items-start justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="text-[12px] font-medium text-[#1e293b]">
                      {flag.name}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                      {flag.detail}
                    </p>
                  </div>
                  {flag.ok ? (
                    <Badge tone="good">Present</Badge>
                  ) : (
                    <Badge tone="warn">Missing</Badge>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              Values are checked for presence only; no key or secret is rendered
              in this page.
            </p>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Backup & export status">
            <dl className="space-y-2.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">Latest audit export</dt>
                <dd className="tabular font-medium text-[#1e293b]">
                  {latestExportRow
                    ? formatStamp(latestExportRow.created_at)
                    : "None yet"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">Latest export dataset</dt>
                <dd className="font-medium text-[#1e293b]">
                  {latestExportRow
                    ? String(latestExportRow.after?.dataset ?? "—")
                    : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">In-app CSV export</dt>
                <dd>
                  <Badge tone="good">Ready</Badge>
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              On-demand CSV exports live in the export centre and are logged in
              the audit trail. Database backups (point-in-time recovery) are
              controlled by the Supabase project owner in the Supabase dashboard
              — this page does not claim a backup exists unless the project
              owner confirms one.
            </p>
            <Link
              href="/admin/exports"
              className="mt-3 inline-block text-[11px] font-medium text-[#1d4ed8] hover:underline"
            >
              Open CSV export centre →
            </Link>
          </Card>

          <Card title="Migrations">
            <ul className="space-y-2 text-[11.5px] leading-relaxed text-[#475569]">
              <li>
                <Badge tone="neutral">Base</Badge> schema, RLS and seed SQL are
                applied through the Supabase SQL Editor.
              </li>
              <li>
                <Badge tone="neutral">Identity</Badge>{" "}
                <code>db/identity-access-correction.sql</code> — role and
                document access correction.
              </li>
              <li>
                <Badge tone={maintenanceReady ? "good" : "warn"}>Admin</Badge>{" "}
                <code>db/admin-operations.sql</code> —{" "}
                {maintenanceReady
                  ? "applied (settings table reachable)."
                  : "not detected (settings table missing)."}
              </li>
            </ul>
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              Run order: <code>identity-access-correction.sql</code>, then{" "}
              <code>admin-operations.sql</code>, both idempotent.
            </p>
          </Card>

          <Card title="Health check">
            <p className="text-[11.5px] leading-relaxed text-[#475569]">
              The client heartbeat calls a lightweight endpoint while a console
              is open. A failed probe closes the session and asks the person to
              sign in again.
            </p>
            <Link
              href="/api/health"
              className="mt-2 inline-block text-[11px] font-medium text-[#1d4ed8] hover:underline"
            >
              Open /api/health →
            </Link>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
