import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";

const sections = [
  {
    title: "Everyday account operations",
    items: [
      [
        "Find and filter people",
        "/admin/people",
        "Search by name, email, roll or staff number; filter by role, university or status; paginate server-side.",
      ],
      [
        "Account 360",
        "/admin/people",
        "Open a person from People to see platform metadata, class links, recent audit entries, role controls, forced sign-out and forced password reset.",
      ],
      [
        "Add an administrator",
        "/admin/people/new-admin",
        "Dedicated form requiring the typed confirmation ADD ADMIN and an official email from your own university.",
      ],
      [
        "Login lockout manager",
        "/admin/security",
        "See active sign-in attempt buckets (10 attempts per 15 minutes) and clear them without changing passwords.",
      ],
    ],
  },
  {
    title: "Enrolment and classes",
    items: [
      [
        "Single registration",
        "/admin/register",
        "Creates a student or faculty account without any phone or identity document field.",
      ],
      [
        "Bulk registration",
        "/admin/register/bulk",
        "Paste or upload a CSV up to 100 rows. Each row is checked independently and reports its own result.",
      ],
      [
        "Class roster manager",
        "/admin/classes",
        "Open a class to see health, add active students to the roster and remove students while preserving attendance history.",
      ],
    ],
  },
  {
    title: "Oversight without crossing boundaries",
    items: [
      [
        "Attendance & sessions",
        "/admin/academics",
        "Read-only campus-wide attendance summary, at-risk list below 75% and session monitor. Teachers still own attendance.",
      ],
      [
        "Leave overview",
        "/admin/leave",
        "Read-only list of leave requests and status. Reasons, medical details and evidence stay with the teacher.",
      ],
      [
        "AI usage monitor",
        "/admin/ai",
        "Check provider configuration, latency against the 5-second target and recent AI call statuses.",
      ],
    ],
  },
  {
    title: "Support and communication",
    items: [
      [
        "Team support inbox",
        "/admin/support",
        "Search conversations, filter unread, reply in the live chat and maintain canned replies.",
      ],
      [
        "Broadcast announcements",
        "/admin/announcements",
        "Send an in-app notification to active accounts by role and university, with delivery history.",
      ],
      [
        "Feedback inbox",
        "/admin/feedback",
        "Triage feedback and bug reports submitted from /feedback. Admin notes are visible to the reporter.",
      ],
    ],
  },
  {
    title: "Data, governance and settings",
    items: [
      [
        "CSV export centre",
        "/admin/exports",
        "Download metadata-only datasets. Exports are formula-safe and recorded in the audit trail.",
      ],
      [
        "Audit trail",
        "/admin/audit",
        "Server-side filters by action, table, record id and time. Detail JSON stays inspectable.",
      ],
      [
        "System health",
        "/admin/system",
        "Configuration presence, table counts, maintenance mode and backup/export status. Secrets are never shown.",
      ],
      [
        "Tenant settings",
        "/admin/universities",
        "Display-only metadata for each university: timezone, semester label and support note.",
      ],
    ],
  },
];

export default async function AdminGuidePage() {
  const { profile } = await requireRole("admin");

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Administrator guide"
      subtitle="A one-page map of the admin console and the boundaries that never move."
      current="/admin/guide"
      badge="Administrator"
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {sections.map((section) => (
            <Card key={section.title} title={section.title}>
              <ul className="divide-y divide-[#f1f5f9]">
                {section.items.map(([name, href, detail]) => (
                  <li key={name} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={href}
                      className="text-[12.5px] font-semibold text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                    >
                      {name} →
                    </Link>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#475569]">
                      {detail}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <div className="space-y-5">
          <Card title="What administrators never see">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-[#475569]">
              <li>
                <Badge tone="bad">Never</Badge> Student phone numbers.
              </li>
              <li>
                <Badge tone="bad">Never</Badge> Passport, visa, residence permit
                images or extracts.
              </li>
              <li>
                <Badge tone="bad">Never</Badge> Private storage paths or
                signed document links.
              </li>
              <li>
                <Badge tone="bad">Never</Badge> Leave reasons, medical details or
                leave evidence attachments.
              </li>
            </ul>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              Administrators manage accounts, classes, support, settings and
              platform oversight. Faculty of the student&apos;s class own contact
              and identity updates and leave decisions.
            </p>
          </Card>

          <Card title="Fixed rules">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-[#475569]">
              <li>Attendance threshold is fixed at 75% and shown to one decimal.</li>
              <li>Three roles only: student, faculty, administrator.</li>
              <li>Face recognition is out of scope.</li>
              <li>At least one active administrator must always remain.</li>
              <li>You cannot change your own role or deactivate yourself.</li>
              <li>Every admin page and action re-checks the database role on the server.</li>
              <li>Offline sessions are closed automatically; the person signs in again on reconnect.</li>
            </ul>
          </Card>

          <Card title="Migration order">
            <ol className="list-decimal space-y-2 pl-4 text-[11.5px] leading-relaxed text-[#475569]">
              <li>
                Run <code>db/identity-access-correction.sql</code> first.
              </li>
              <li>
                Then run <code>db/admin-operations.sql</code> in the Supabase SQL
                Editor. Both are idempotent.
              </li>
              <li>
                If a new table or column is missing, the related page shows a
                clear setup note instead of failing silently.
              </li>
            </ol>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
