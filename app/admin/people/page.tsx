import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, Stat, compactField, label } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { universities } from "@/lib/universities";
import { PeopleTable, type PersonRow } from "./PeopleTable";

const PAGE_SIZE = 25;
const ROLES = ["student", "faculty", "admin"] as const;

function searchPattern(value: string) {
  // PostgREST's `or` expression uses commas and parentheses as syntax; keep
  // user text safe and collapse wildcards so a search cannot widen itself.
  return value
    .trim()
    .replace(/[,()%_\\]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

function pageHref(params: {
  q: string;
  role: string;
  university: string;
  status: string;
  page: number;
}) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.role) query.set("role", params.role);
  if (params.university) query.set("university", params.university);
  if (params.status) query.set("status", params.status);
  if (params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/admin/people?${qs}` : "/admin/people";
}

export default async function AdminPeoplePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    university?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const { supabase, user, profile } = await requireRole("admin");

  const q = String(params.q ?? "").trim().slice(0, 80);
  const role = ROLES.includes(String(params.role) as (typeof ROLES)[number])
    ? String(params.role)
    : "";
  const university = universities.some(
    (entry) => entry.name === params.university,
  )
    ? String(params.university)
    : "";
  const status =
    params.status === "active" || params.status === "disabled"
      ? params.status
      : "";
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  let query = supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, student_no, staff_no, department, university, is_active",
      { count: "exact" },
    );

  const search = searchPattern(q);
  if (search) {
    const pattern = `%${search}%`;
    query = query.or(
      [
        `full_name.ilike.${pattern}`,
        `email.ilike.${pattern}`,
        `student_no.ilike.${pattern}`,
        `staff_no.ilike.${pattern}`,
        `department.ilike.${pattern}`,
      ].join(","),
    );
  }
  if (role) query = query.eq("role", role);
  if (university) query = query.eq("university", university);
  if (status === "active") query = query.eq("is_active", true);
  if (status === "disabled") query = query.eq("is_active", false);

  // range is applied after the filter builder, so PostgREST returns the exact
  // count over every matching row and only this page in `data`.
  const from = (requestedPage - 1) * PAGE_SIZE;
  const { data, error, count } = await query
    .order("role")
    .order("full_name")
    .range(from, from + PAGE_SIZE - 1);

  const rows = (data ?? []) as PersonRow[];
  const totalRows = count ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);

  const [
    { data: summaryRows },
    studentCount,
    facultyCount,
    adminCount,
  ] = await Promise.all([
    supabase.from("profiles").select("role, is_active"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "faculty"),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin"),
  ]);

  const allSummary = (summaryRows ?? []) as { role: string; is_active: boolean }[];
  const disabled = allSummary.filter((row) => !row.is_active).length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="People"
      subtitle="Every account on the campus, with server-side search, role and tenant filters, and pagination."
      current="/admin/people"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Accounts" value={allSummary.length || totalRows} />
        <Stat label="Students" value={studentCount.count ?? 0} tone="info" />
        <Stat label="Faculty" value={facultyCount.count ?? 0} />
        <Stat label="Admins" value={adminCount.count ?? 0} />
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
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/admin/people/new-admin"
                className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[11.5px] font-medium text-[#475569] hover:bg-[#f8fafc]"
              >
                + Add admin
              </Link>
              <Link
                href="/admin/register"
                className="rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#1e40af]"
              >
                + Register person
              </Link>
            </div>
          }
        >
          <form
            method="get"
            action="/admin/people"
            className="grid gap-3 border-b border-[#eef0f3] pb-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr_auto]"
          >
            <div>
              <label className={label} htmlFor="people-search">
                Search
              </label>
              <input
                id="people-search"
                name="q"
                defaultValue={q}
                placeholder="Name, email, roll or staff number"
                className={compactField}
              />
            </div>
            <div>
              <label className={label} htmlFor="people-role">
                Role
              </label>
              <select
                id="people-role"
                name="role"
                defaultValue={role}
                className={compactField}
              >
                <option value="">All roles</option>
                <option value="student">Students</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admins</option>
              </select>
            </div>
            <div>
              <label className={label} htmlFor="people-university">
                University
              </label>
              <select
                id="people-university"
                name="university"
                defaultValue={university}
                className={compactField}
              >
                <option value="">All universities</option>
                {universities.map((entry) => (
                  <option key={entry.slug} value={entry.name}>
                    {entry.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="people-status">
                Status
              </label>
              <select
                id="people-status"
                name="status"
                defaultValue={status}
                className={compactField}
              >
                <option value="">Any status</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#1e40af]"
              >
                Filter
              </button>
              {q || role || university || status ? (
                <Link
                  href="/admin/people"
                  className="rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12px] text-[#475569] hover:bg-[#f8fafc]"
                >
                  Reset
                </Link>
              ) : null}
            </div>
          </form>

          <div className="mb-2 mt-3 flex items-center justify-between gap-3">
            <p className="tabular text-[11px] text-[#64748b]">
              Showing {rows.length === 0 ? 0 : from + 1}–
              {Math.min(from + rows.length, totalRows)} of {totalRows}
            </p>
          </div>

          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              Could not load people: {error.message}
            </p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#64748b]">
              No account matches these filters.
            </p>
          ) : (
            <PeopleTable rows={rows} selfId={user.id} />
          )}

          {totalPages > 1 ? (
            <nav
              aria-label="People pages"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0f3] pt-3"
            >
              <p className="tabular text-[11px] text-[#64748b]">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                {currentPage > 1 ? (
                  <Link
                    href={pageHref({
                      q,
                      role,
                      university,
                      status,
                      page: currentPage - 1,
                    })}
                    className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[11.5px] text-[#475569] hover:bg-[#f8fafc]"
                  >
                    ← Previous
                  </Link>
                ) : null}
                {currentPage < totalPages ? (
                  <Link
                    href={pageHref({
                      q,
                      role,
                      university,
                      status,
                      page: currentPage + 1,
                    })}
                    className="rounded-lg border border-[#e5e7eb] px-3 py-1.5 text-[11.5px] text-[#475569] hover:bg-[#f8fafc]"
                  >
                    Next →
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : null}
        </Card>
      </div>
    </StaffShell>
  );
}
