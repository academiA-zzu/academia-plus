import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { RegisterForm } from "./RegisterForm";

/**
 * The registrar's desk.
 *
 * This is the only way a student account comes into existence: the university
 * enters the student, not the other way round. It needs the service-role key on
 * the server, because creating an Auth user is an administrator operation.
 */
export default async function AdminRegisterPage() {
  const { supabase, profile } = await requireRole("admin");

  const { data: classes } = await supabase
    .from("classes")
    .select("id, code, name")
    .order("code");

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Register a student or teacher"
      subtitle="Issue an account, then hand the ID and temporary password to the person."
      current="/admin/register"
      badge="Administrator"
    >
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card title="New account">
          <RegisterForm
            classes={(classes ?? []) as { id: string; code: string; name: string }[]}
          />
        </Card>

        <Card title="How it works">
          <ol className="space-y-3 text-[12px] leading-relaxed text-[#475569]">
            <li>1. Enter the person&apos;s name, roll number and university email.</li>
            <li>2. Set a temporary password and enrol the student in a class.</li>
            <li>
              3. Give them the credentials. They sign in with the roll number or
              the email, whichever they remember.
            </li>
            <li>
              4. They can change their photo and phone number, but not their
              name, roll number, role or email — those stay with you.
            </li>
          </ol>
          <p className="mt-4 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-3 py-2 text-[11px] leading-relaxed text-[#64748b]">
            If registration says the server is not configured, add
            SUPABASE_SERVICE_ROLE_KEY to the environment. It is required to
            create Auth users and it never reaches the browser.
          </p>
          <Link
            href="/admin/people"
            className="mt-3 inline-block text-[11.5px] font-medium text-[#1d4ed8]"
          >
            ← Back to people
          </Link>
        </Card>
      </div>
    </StaffShell>
  );
}
