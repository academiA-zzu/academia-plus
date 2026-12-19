import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { BulkRegisterForm } from "./BulkRegisterForm";

export default async function BulkRegisterPage() {
  const { profile } = await requireRole("admin");

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Bulk registration"
      subtitle="Create several student or faculty accounts from one CSV. Each row is checked by the same server rules as the single registrar."
      current="/admin/register/bulk"
      badge="Administrator"
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="CSV batch">
          <BulkRegisterForm />
        </Card>
        <div className="space-y-5">
          <Card title="Rules applied to every row">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-[#475569]">
              <li>Student or faculty role only; admin accounts use the dedicated add-admin form.</li>
              <li>Email must be on your own university&apos;s official domain.</li>
              <li>Roll/staff number and email must be unique.</li>
              <li>Passwords must satisfy the server-side password policy.</li>
              <li>Class code is optional for students and must already exist.</li>
              <li>No phone, document or identity data is accepted or stored by this form.</li>
            </ul>
          </Card>
          <div className="flex flex-col gap-2 text-[11.5px] font-medium text-[#1d4ed8]">
            <Link href="/admin/register" className="hover:underline">
              ← Single registration
            </Link>
            <Link href="/admin/people" className="hover:underline">
              ← All people
            </Link>
          </div>
        </div>
      </div>
    </StaffShell>
  );
}
