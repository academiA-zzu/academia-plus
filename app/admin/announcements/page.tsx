import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, EmptyState, Stat, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { universities } from "@/lib/universities";
import { sendBroadcast } from "./actions";

type BroadcastRow = {
  id: string;
  title: string;
  body: string;
  audience_role: string | null;
  audience_university: string | null;
  recipient_count: number;
  created_at: string;
  created_by: string | null;
};

export default async function AdminAnnouncementsPage() {
  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("broadcasts")
    .select(
      "id, title, body, audience_role, audience_university, recipient_count, created_at, created_by",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  const broadcasts = (data ?? []) as BroadcastRow[];

  const creatorIds = Array.from(
    new Set(broadcasts.map((row) => row.created_by).filter(Boolean)),
  ) as string[];
  const { data: creators } = creatorIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", creatorIds)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };
  const creatorName = (id: string | null) => {
    if (!id) return "System";
    const person = (creators ?? []).find((row) => row.id === id);
    return person?.full_name ?? person?.email ?? "Unknown";
  };

  const totalRecipients = broadcasts.reduce(
    (sum, row) => sum + row.recipient_count,
    0,
  );

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Broadcast announcements"
      subtitle="Send a notification to active accounts by role and university. Delivery is written to each person's alerts and recorded in broadcast history."
      current="/admin/announcements"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Broadcasts shown" value={broadcasts.length} hint="Newest 50" />
        <Stat label="Notifications delivered" value={totalRecipients} hint="Across shown broadcasts" />
        <Stat
          label="Audience choices"
          value={`${universities.length} tenants`}
          hint="All, or one university and role"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card title="Broadcast history">
          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              Broadcasts are not enabled yet. Run <code>db/admin-operations.sql</code>{" "}
              in Supabase, then reload this page. ({error.message})
            </p>
          ) : broadcasts.length === 0 ? (
            <EmptyState title="No broadcast sent yet">
              Compose one on the right. It appears as a notification in each
              matching active account; the history below keeps the sender,
              audience and recipient count.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {broadcasts.map((broadcast) => (
                <li key={broadcast.id} className="py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-[#1e293b]">
                      {broadcast.title}
                    </p>
                    <span className="tabular text-[10.5px] text-[#64748b]">
                      {formatStamp(broadcast.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#475569]">
                    {broadcast.body}
                  </p>
                  <p className="mt-1.5 text-[10.5px] text-[#64748b]">
                    {broadcast.recipient_count} recipient
                    {broadcast.recipient_count === 1 ? "" : "s"} ·{" "}
                    {broadcast.audience_role ?? "all active roles"} ·{" "}
                    {broadcast.audience_university ?? "all universities"} · sent
                    by {creatorName(broadcast.created_by)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="New broadcast">
          <ActionForm
            action={sendBroadcast}
            label="Send broadcast"
            pendingLabel="Sending…"
          >
            <label className={label} htmlFor="broadcast-title">
              Title
            </label>
            <input
              id="broadcast-title"
              name="title"
              required
              maxLength={120}
              className={field}
              placeholder="e.g. Campus system notice"
            />
            <label className={`${label} mt-3`} htmlFor="broadcast-body">
              Message
            </label>
            <textarea
              id="broadcast-body"
              name="body"
              required
              maxLength={1000}
              rows={5}
              className={field}
              placeholder="Write the announcement…"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="broadcast-role">
                  Audience role
                </label>
                <select
                  id="broadcast-role"
                  name="audience_role"
                  className={field}
                  defaultValue=""
                >
                  <option value="">All active roles</option>
                  <option value="student">Students</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Administrators</option>
                </select>
              </div>
              <div>
                <label className={label} htmlFor="broadcast-university">
                  Audience university
                </label>
                <select
                  id="broadcast-university"
                  name="audience_university"
                  className={field}
                  defaultValue=""
                >
                  <option value="">All universities</option>
                  {universities.map((entry) => (
                    <option key={entry.slug} value={entry.name}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              Only active accounts receive the notification. No email is sent,
              and there is no undo: check the audience before sending.
            </p>
          </ActionForm>
        </Card>
      </div>
    </StaffShell>
  );
}
