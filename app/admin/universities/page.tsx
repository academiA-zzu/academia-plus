import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { universities } from "@/lib/universities";

export default async function AdminUniversitiesPage() {
  const { supabase, profile } = await requireRole("admin");

  const [{ data: peopleRows }, { data: classRows }] = await Promise.all([
    supabase.from("profiles").select("university, role"),
    supabase
      .from("classes")
      .select("id, profiles!classes_faculty_id_fkey(university)"),
  ]);

  const people = (peopleRows ?? []) as {
    university: string | null;
    role: string;
  }[];
  const classes = (classRows ?? []) as unknown as {
    id: string;
    profiles: { university: string | null } | null;
  }[];

  const summary = universities.map((university) => {
    const members = people.filter((row) => row.university === university.name);
    return {
      ...university,
      total: members.length,
      students: members.filter((row) => row.role === "student").length,
      staff: members.filter((row) => row.role !== "student").length,
      classes: classes.filter(
        (row) => row.profiles?.university === university.name,
      ).length,
    };
  });

  const linked = summary.reduce((sum, row) => sum + row.total, 0);
  const unlinked = people.filter((row) => !row.university).length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Universities"
      subtitle="The ten tenants, their domains, and how many accounts each one holds."
      current="/admin/universities"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Tenants"
          value={universities.length}
          hint="One sign-in door each"
        />
        <Stat label="Linked accounts" value={linked} />
        <Stat
          label="Without a university"
          value={unlinked}
          tone={unlinked > 0 ? "warn" : "good"}
          hint="Not tied to a tenant"
        />
        <Stat
          label="Classes"
          value={summary.reduce((sum, row) => sum + row.classes, 0)}
        />
      </div>

      <ul className="mt-5 grid gap-3 md:grid-cols-2">
        {summary.map((university) => (
          <li
            key={university.slug}
            className="rounded-xl border border-[#e5e7eb] bg-white p-4"
          >
            <div className="flex items-start gap-3">
              {/* These wordmarks are white ink on transparent, so the tile is
                  part of the mark: the same navy the sign-in list uses. */}
              <span className="flex h-12 w-[120px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0e3a6d]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={university.logo}
                  alt=""
                  loading="eager"
                  className="h-full w-full object-contain p-1.5"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug text-[#0f172a]">
                  {university.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748b]">
                  {university.localName} · {university.city}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {university.domains.map((domain) => (
                    <span
                      key={domain}
                      className="tabular rounded border border-[#e5e7eb] bg-[#f8fafc] px-1.5 py-0.5 text-[10px] text-[#475569]"
                    >
                      @{domain}
                    </span>
                  ))}
                  {university.status === "live" ? (
                    <Badge tone="good">Live</Badge>
                  ) : (
                    <Badge tone="neutral">Preview</Badge>
                  )}
                  <Link
                    href={`/admin/universities/${university.slug}`}
                    className="text-[10.5px] font-medium text-[#1d4ed8] hover:underline"
                  >
                    Settings →
                  </Link>
                </div>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-4 gap-2 border-t border-[#f1f5f9] pt-2.5">
              {[
                ["People", university.total],
                ["Students", university.students],
                ["Staff", university.staff],
                ["Classes", university.classes],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <dt className="text-[9.5px] uppercase tracking-wider text-[#64748b]">
                    {label}
                  </dt>
                  <dd className="tabular mt-0.5 text-[15px] font-semibold text-[#0f172a]">
                    {value as number}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="What a tenant decides">
          <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-[#475569]">
            <li>
              <span className="font-semibold text-[#1e293b]">
                The email domain.
              </span>{" "}
              An account signs in through the university it picked; an address
              from another tenant is refused before a password is checked.
            </li>
            <li>
              <span className="font-semibold text-[#1e293b]">
                The logo and crest.
              </span>{" "}
              The official artwork is stored locally and shown unchanged — no
              recolouring and no substitutes.
            </li>
            <li>
              <span className="font-semibold text-[#1e293b]">
                The campus context.
              </span>{" "}
              Language, city and the campus map the student sees follow the
              tenant.
            </li>
            <li>
              <span className="font-semibold text-[#1e293b]">
                The accounts.
              </span>{" "}
              Adding a university is one registry entry plus its accounts in
              Supabase; no page is rewritten.
            </li>
          </ul>
        </Card>

        <Card title="Unlinked accounts">
          {unlinked === 0 ? (
            <p className="text-[12px] leading-relaxed text-[#64748b]">
              Every account is tied to a university.
            </p>
          ) : (
            <p className="text-[12px] leading-relaxed text-[#64748b]">
              {unlinked} account{unlinked === 1 ? "" : "s"} have no university
              yet. They can still sign in, but the shell cannot show a tenant
              name. Fill the column in Supabase when the record is confirmed.
            </p>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
