import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { findUniversity, universities } from "@/lib/universities";
import { saveUniversitySettings } from "./actions";

export default async function AdminUniversitySettingsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const university = findUniversity(slug);
  if (!university) notFound();

  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("university_settings")
    .select("university_slug, timezone, semester_label, support_note, updated_at")
    .eq("university_slug", slug)
    .maybeSingle();

  const settings = data as {
    university_slug: string;
    timezone: string;
    semester_label: string | null;
    support_note: string | null;
    updated_at: string;
  } | null;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title={`${university.name} settings`}
      subtitle="Display-only tenant metadata: timezone, semester label and support note. Access rules and university domains stay immutable in code."
      current="/admin/universities"
      badge="Administrator"
    >
      <div className="mb-4">
        <Link
          href="/admin/universities"
          className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
        >
          ← All universities ({universities.length})
        </Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card title="Display settings">
          {error ? (
            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
              Tenant settings are not enabled yet. Run{" "}
              <code>db/admin-operations.sql</code> in Supabase, then reload. (
              {error.message})
            </p>
          ) : null}
          <ActionForm
            action={saveUniversitySettings}
            label="Save tenant settings"
            pendingLabel="Saving…"
            hidden={{ slug }}
          >
            <label className={label} htmlFor="tenant-timezone">
              Timezone
            </label>
            <input
              id="tenant-timezone"
              name="timezone"
              required
              maxLength={60}
              defaultValue={settings?.timezone ?? "Asia/Shanghai"}
              placeholder="Asia/Shanghai"
              className={field}
            />

            <label className={`${label} mt-3`} htmlFor="tenant-semester">
              Semester label
            </label>
            <input
              id="tenant-semester"
              name="semester_label"
              maxLength={80}
              defaultValue={settings?.semester_label ?? ""}
              placeholder="e.g. 2026–27 First semester"
              className={field}
            />

            <label className={`${label} mt-3`} htmlFor="tenant-note">
              Support note
            </label>
            <textarea
              id="tenant-note"
              name="support_note"
              rows={3}
              maxLength={500}
              defaultValue={settings?.support_note ?? ""}
              placeholder="Short note shown to the platform team for this tenant"
              className={field}
            />
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              These values are operational notes only. They cannot change
              sign-in domains, role rules, attendance thresholds or the 75%
              policy.
            </p>
          </ActionForm>
          {settings?.updated_at ? (
            <p className="mt-3 text-[10.5px] text-[#64748b]">
              Last saved {formatStamp(settings.updated_at)}.
            </p>
          ) : null}
        </Card>

        <div className="space-y-5">
          <Card title="Tenant identity">
            <dl className="space-y-2 text-[11.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">University</dt>
                <dd className="text-right font-medium text-[#1e293b]">
                  {university.name}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Local name</dt>
                <dd className="text-right text-[#334155]">
                  {university.localName}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">City</dt>
                <dd className="text-right text-[#334155]">{university.city}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Official domains</dt>
                <dd className="text-right text-[#334155]">
                  {university.domains.map((domain) => `@${domain}`).join(", ")}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Status</dt>
                <dd className="text-right text-[#334155]">
                  {university.status}
                </dd>
              </div>
            </dl>
          </Card>
          <Card title="Fixed rules">
            <p className="text-[11.5px] leading-relaxed text-[#475569]">
              Tenant settings never alter access control. The role model
              (student read-only profile, faculty of the class manage identity
              and contact, admin manages platform accounts only), the 75%
              attendance threshold and the sign-in domain check are enforced in
              code and Row Level Security.
            </p>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
