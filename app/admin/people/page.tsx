import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { StaffShell } from "@/components/StaffShell";
import { Card, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { PeopleTable, type PersonRow } from "./PeopleTable";

export default async function AdminPeoplePage() {
  const { supabase, user, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, student_no, staff_no, department, university, is_active",
    )
    .order("role")
    .order("full_name")
    .limit(500);

  const rows = (data ?? []) as PersonRow[];
  const students = rows.filter((row) => row.role === "student").length;
  const faculty = rows.filter((row) => row.role === "faculty").length;
  const admins = rows.filter((row) => row.role === "admin").length;
  const disabled = rows.filter((row) => !row.is_active).length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="People"
      subtitle="Every account on the campus, with its role, university and access state."
      current="/admin/people"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Accounts" value={rows.length} />
        <Stat label="Students" value={students} tone="info" />
        <Stat label="Faculty" value={faculty} />
        <Stat label="Admins" value={admins} />
        <Stat
          label="Disabled"
          value={disabled}
          tone={disabled > 0 ? "warn" : "neutral"}
          hint="Cannot sign in"
        />
      </div>

      <div className="mt-5">
        <Card
          title="All accounts"
          action={
            <Link
              href="/admin/register"
              className="rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#1e40af]"
            >
              + Register student
            </Link>
          }
        >
          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              Could not load people: {error.message}
            </p>
          ) : (
            <PeopleTable rows={rows} selfId={user.id} />
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
