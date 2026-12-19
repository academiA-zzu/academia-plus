import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { createAdminAccount } from "./actions";

export default async function NewAdminPage() {
  const { profile } = await requireRole("admin");

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Add an administrator"
      subtitle="Create an additional administrator account for your university. The typed confirmation is checked on the server."
      current="/admin/people/new-admin"
      badge="Administrator"
    >
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card title="New administrator account">
          <ActionForm
            action={createAdminAccount}
            label="Create administrator"
            pendingLabel="Creating…"
          >
            <label className={label} htmlFor="admin-name">
              Full name
            </label>
            <input
              id="admin-name"
              name="full_name"
              required
              minLength={3}
              className={field}
              placeholder="Full name as on the staff record"
            />

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="admin-email">
                  University email
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  required
                  className={field}
                  placeholder="name@zzu.edu.cn"
                />
              </div>
              <div>
                <label className={label} htmlFor="admin-staff-no">
                  Staff number
                </label>
                <input
                  id="admin-staff-no"
                  name="staff_no"
                  required
                  className={field}
                  placeholder="ZZU-STAFF-…"
                />
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="admin-department">
                  Department (optional)
                </label>
                <input
                  id="admin-department"
                  name="department"
                  className={field}
                  placeholder="Software Engineering"
                />
              </div>
              <div>
                <label className={label} htmlFor="admin-password">
                  Temporary password
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="text"
                  required
                  autoComplete="off"
                  className={field}
                  placeholder="Strong temporary password"
                />
              </div>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#64748b]">
              Password policy: at least 1 lowercase, 2 capitals, 2 numbers and
              3 special characters. Checked on the server.
            </p>

            <label className={`${label} mt-4`} htmlFor="admin-confirmation">
              Type <code>ADD ADMIN</code> to confirm
            </label>
            <input
              id="admin-confirmation"
              name="confirmation"
              required
              autoComplete="off"
              className={field}
              placeholder="ADD ADMIN"
            />
          </ActionForm>
        </Card>

        <div className="space-y-5">
          <Card title="Guardrails">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-[#475569]">
              <li>
                The email must belong to your own university&apos;s official
                domains.
              </li>
              <li>
                A new administrator can manage platform accounts, classes,
                support and settings — but still cannot open student identity
                documents or phone numbers.
              </li>
              <li>
                Cannot change your own role or deactivate yourself; at least one
                active administrator must remain.
              </li>
              <li>
                Every administrator creation is written to the append-only
                audit trail.
              </li>
            </ul>
          </Card>
          <Link
            href="/admin/people"
            className="inline-block text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
          >
            ← Back to people
          </Link>
        </div>
      </div>
    </StaffShell>
  );
}
