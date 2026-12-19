import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import {
  Badge,
  Card,
  DataRow,
  EmptyState,
  Stat,
} from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  forcePasswordResetPerson,
  forceSignOutPerson,
  togglePersonActive,
} from "../../actions";
import { PersonRoleForm } from "../PeopleTable";

type AccountMeta = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  student_no: string | null;
  staff_no: string | null;
  department: string | null;
  university: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  must_change_password?: boolean;
  session_revoked_at?: string | null;
  password_changed_at?: string | null;
};

type ClassLink = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  joined_at?: string;
};

/**
 * Account 360 — platform metadata only.
 *
 * Deliberately selects explicit profile columns: never phone, never identity
 * documents, never storage paths. Administrators manage accounts, not a
 * student's private identity record.
 */
export default async function AdminPersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase, user, profile } = await requireRole("admin");

  const withFlags = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, student_no, staff_no, department, university, is_active, created_at, updated_at, must_change_password, session_revoked_at, password_changed_at",
    )
    .eq("id", id)
    .maybeSingle();

  let account = withFlags.data as AccountMeta | null;
  if (withFlags.error) {
    const fallback = await supabase
      .from("profiles")
      .select(
        "id, full_name, email, role, student_no, staff_no, department, university, is_active, created_at, updated_at",
      )
      .eq("id", id)
      .maybeSingle();
    account = fallback.data as AccountMeta | null;
  }
  if (!account) notFound();

  let classLinks: ClassLink[] = [];
  if (account.role === "student") {
    const { data } = await supabase
      .from("class_members")
      .select(
        "joined_at, classes!class_members_class_id_fkey(id, code, name, is_active)",
      )
      .eq("student_id", id);
    classLinks = ((data ?? []) as unknown as {
      joined_at: string;
      classes: ClassLink | null;
    }[])
      .filter((row) => row.classes)
      .map((row) => ({ ...row.classes!, joined_at: row.joined_at }));
  } else if (account.role === "faculty") {
    const { data } = await supabase
      .from("classes")
      .select("id, code, name, is_active")
      .eq("faculty_id", id)
      .order("code");
    classLinks = (data ?? []) as ClassLink[];
  }

  const { data: auditData } = await supabase
    .from("audit_log")
    .select("id, action, entity, entity_id, created_at, after")
    .or(`actor_id.eq.${id},entity_id.eq.${id}`)
    .order("created_at", { ascending: false })
    .limit(15);

  // Active sign-in attempts for this person, read through the service-role
  // client after requireRole("admin") because rate_limit_events has no RLS
  // policy for ordinary clients.
  let loginAttempts = 0;
  const admin = createAdminClient();
  if (admin) {
    const keys = [
      account.email,
      account.student_no,
      account.staff_no,
    ]
      .filter((value): value is string => Boolean(value))
      .map((value) => `login:${value.trim().toLowerCase()}`);
    if (keys.length > 0) {
      const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      const { count } = await admin
        .from("rate_limit_events")
        .select("id", { count: "exact", head: true })
        .in("bucket_key", keys)
        .gte("created_at", cutoff);
      loginAttempts = count ?? 0;
    }
  }

  const self = account.id === user.id;
  const locked = loginAttempts >= 10;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title={account.full_name ?? account.email}
      subtitle="Account 360: platform metadata, role and security controls. Identity documents and phone numbers are never shown to administrators."
      current="/admin/people"
      badge="Administrator"
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          href="/admin/people"
          className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
        >
          ← All people
        </Link>
        <Link
          href={`/admin/search?q=${encodeURIComponent(account.email)}`}
          className="text-[11.5px] font-medium text-[#475569] hover:text-[#1d4ed8] hover:underline"
        >
          Search related records
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Role"
          value={account.role}
          tone={account.role === "admin" ? "info" : "neutral"}
        />
        <Stat
          label="Account state"
          value={account.is_active ? "Active" : "Disabled"}
          tone={account.is_active ? "good" : "warn"}
        />
        <Stat
          label="Class links"
          value={classLinks.length}
          hint={
            account.role === "student"
              ? "Enrolled classes"
              : account.role === "faculty"
                ? "Classes assigned"
                : "Not applicable"
          }
        />
        <Stat
          label="Login attempts"
          value={loginAttempts}
          tone={locked ? "bad" : loginAttempts > 0 ? "warn" : "neutral"}
          hint={
            locked
              ? "Locked in the last 15 minutes"
              : "Last 15-minute window"
          }
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card title="Profile metadata">
            <DataRow label="Full name">{account.full_name ?? "—"}</DataRow>
            <DataRow label="Email">{account.email}</DataRow>
            <DataRow label="Role">
              <Badge tone={account.role === "admin" ? "info" : "neutral"}>
                {account.role}
              </Badge>
            </DataRow>
            <DataRow label={account.role === "student" ? "Student number" : "Staff number"}>
              {account.student_no ?? account.staff_no ?? "—"}
            </DataRow>
            <DataRow label="Department">{account.department ?? "—"}</DataRow>
            <DataRow label="University">{account.university ?? "—"}</DataRow>
            <DataRow label="Created">{formatStamp(account.created_at)}</DataRow>
            <DataRow label="Last profile update">
              {formatStamp(account.updated_at)}
            </DataRow>
            <DataRow label="Password change required">
              {account.must_change_password ? (
                <Badge tone="warn">Required</Badge>
              ) : (
                "No"
              )}
            </DataRow>
            <DataRow label="Last forced sign-out">
              {account.session_revoked_at
                ? formatStamp(account.session_revoked_at)
                : "Never"}
            </DataRow>
            <DataRow label="Last password change">
              {account.password_changed_at
                ? formatStamp(account.password_changed_at)
                : "Not recorded"}
            </DataRow>
          </Card>

          <Card title="Class links">
            {classLinks.length === 0 ? (
              <EmptyState title="No class links">
                This account is not attached to any class roster or teaching
                assignment.
              </EmptyState>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {classLinks.map((klass) => (
                  <li
                    key={klass.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <div>
                      <Link
                        href={`/admin/classes/${klass.id}`}
                        className="text-[12px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                      >
                        {klass.code} · {klass.name}
                      </Link>
                      {klass.joined_at ? (
                        <p className="text-[10px] text-[#64748b]">
                          Joined {formatStamp(klass.joined_at)}
                        </p>
                      ) : null}
                    </div>
                    {klass.is_active ? (
                      <Badge tone="good">Active</Badge>
                    ) : (
                      <Badge tone="neutral">Archived</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Recent audit entries">
            {!auditData || auditData.length === 0 ? (
              <p className="text-[12px] text-[#64748b]">
                No audit entry references this account yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {(auditData as {
                  id: string;
                  action: string;
                  entity: string;
                  entity_id: string | null;
                  created_at: string;
                  after: Record<string, unknown> | null;
                }[]).map((row) => (
                  <li key={row.id} className="py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11.5px] text-[#334155]">
                        <Badge tone={row.action === "create" ? "good" : "info"}>
                          {row.action}
                        </Badge>{" "}
                        <span className="tabular">{row.entity}</span>
                      </p>
                      <span className="tabular text-[10.5px] text-[#64748b]">
                        {formatStamp(row.created_at)}
                      </span>
                    </div>
                    {row.after ? (
                      <p className="mt-1 break-words text-[10.5px] text-[#64748b]">
                        {Object.entries(row.after)
                          .slice(0, 4)
                          .map(([key, value]) => `${key}: ${String(value)}`)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Role and access">
            <p className="mb-2 text-[11px] leading-relaxed text-[#64748b]">
              {self
                ? "You cannot change your own role or disable your own account."
                : "Promoting to administrator requires typing PROMOTE ADMIN. At least one active administrator always remains."}
            </p>
            <PersonRoleForm
              personId={account.id}
              role={account.role}
              disabled={self}
            />
            {!self ? (
              <div className="mt-3 border-t border-[#eef0f3] pt-3">
                <ActionButton
                  action={togglePersonActive}
                  label={account.is_active ? "Disable account" : "Enable account"}
                  tone={account.is_active ? "danger" : "quiet"}
                  hidden={{
                    id: account.id,
                    is_active: account.is_active ? "false" : "true",
                  }}
                  confirm={
                    account.is_active
                      ? `Disable ${account.full_name ?? account.email}? They will not be able to sign in.`
                      : undefined
                  }
                />
              </div>
            ) : null}
          </Card>

          <Card title="Account security">
            <p className="mb-3 text-[11px] leading-relaxed text-[#64748b]">
              Session revocation is checked in middleware using the session
              record and profile flag. The person must sign in again; a forced
              password reset also keeps them on the password page until they
              choose a new password.
            </p>
            {locked ? (
              <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
                This account has {loginAttempts} failed sign-in attempts in the
                last 15 minutes and may be locked.
              </p>
            ) : null}
            <div className="space-y-2.5">
              <ActionButton
                action={forceSignOutPerson}
                label="Force sign out all sessions"
                tone="quiet"
                hidden={{ id: account.id }}
                confirm={`End every existing session for ${account.full_name ?? account.email}?`}
                className="block"
              />
              <ActionButton
                action={forcePasswordResetPerson}
                label="Force password reset"
                tone="danger"
                hidden={{ id: account.id }}
                confirm={`End sessions and require ${account.full_name ?? account.email} to choose a new password after signing in?`}
                className="block"
              />
            </div>
            <Link
              href="/admin/security"
              className="mt-3 inline-block text-[11px] font-medium text-[#1d4ed8] hover:underline"
            >
              Open login lockout manager →
            </Link>
          </Card>

          <Card title="Administrative boundary">
            <p className="text-[11.5px] leading-relaxed text-[#475569]">
              This page shows account metadata only. Administrators cannot open
              a student&apos;s identity documents, storage files or phone
              number. Teachers of the student&apos;s class own those records,
              and leave decisions stay with the teacher.
            </p>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
