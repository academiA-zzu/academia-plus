import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, compactField, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { updateFeedbackStatus } from "./actions";

type FeedbackAdminRow = {
  id: string;
  user_id: string;
  category: string;
  subject: string;
  body: string;
  page_path: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  profiles: {
    full_name: string | null;
    email: string;
    role: string;
    student_no: string | null;
  } | null;
};

const statuses = ["open", "reviewing", "resolved", "closed"] as const;

const statusTone = {
  open: "warn",
  reviewing: "info",
  resolved: "good",
  closed: "neutral",
} as const;

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const statusFilter = statuses.includes(
    String(params.status) as (typeof statuses)[number],
  )
    ? String(params.status)
    : "";

  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("feedback_reports")
    .select(
      "id, user_id, category, subject, body, page_path, status, admin_note, created_at, updated_at, profiles!feedback_reports_user_id_fkey(full_name, email, role, student_no)",
    )
    .order("created_at", { ascending: false })
    .limit(300);
  const allRows = (data ?? []) as unknown as FeedbackAdminRow[];
  const rows = statusFilter
    ? allRows.filter((row) => row.status === statusFilter)
    : allRows;
  const counts = {
    open: allRows.filter((row) => row.status === "open").length,
    reviewing: allRows.filter((row) => row.status === "reviewing").length,
    resolved: allRows.filter((row) => row.status === "resolved").length,
    closed: allRows.filter((row) => row.status === "closed").length,
  };

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Feedback & bug inbox"
      subtitle="Triage reports from students and staff. Reports include account metadata only — never phone or identity documents."
      current="/admin/feedback"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open" value={counts.open} tone={counts.open > 0 ? "warn" : "good"} />
        <Stat label="Reviewing" value={counts.reviewing} tone="info" />
        <Stat label="Resolved" value={counts.resolved} tone="good" />
        <Stat label="Closed" value={counts.closed} />
      </div>

      <div className="mt-5">
        <Card
          title="Reports"
          action={
            <form method="get" action="/admin/feedback" className="flex items-center gap-2">
              <label className="sr-only" htmlFor="feedback-status-filter">
                Filter status
              </label>
              <select
                id="feedback-status-filter"
                name="status"
                defaultValue={statusFilter}
                className={`${compactField} w-auto`}
              >
                <option value="">All statuses</option>
                {statuses.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[11px] font-medium text-[#475569] hover:bg-[#f8fafc]"
              >
                Filter
              </button>
            </form>
          }
        >
          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              Feedback storage is not enabled yet. Run{" "}
              <code>db/admin-operations.sql</code> in Supabase. ({error.message})
            </p>
          ) : rows.length === 0 ? (
            <EmptyState title="No feedback matches">
              When a signed-in user submits the feedback/bug box, it appears
              here with its category, account metadata and triage controls.
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="rounded-xl border border-[#e5e7eb] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[12.5px] font-semibold text-[#0f172a]">
                        {row.subject}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                        {row.profiles?.full_name ?? "Unknown"} ·{" "}
                        {row.profiles?.email ?? row.user_id} ·{" "}
                        {row.profiles?.role ?? "account"} ·{" "}
                        {row.profiles?.student_no ?? "no student number"}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                        {row.category} · {formatStamp(row.created_at)}
                        {row.page_path ? ` · ${row.page_path}` : ""}
                      </p>
                    </div>
                    <Badge
                      tone={
                        statusTone[row.status as keyof typeof statusTone] ??
                        "neutral"
                      }
                    >
                      {row.status}
                    </Badge>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#475569]">
                    {row.body}
                  </p>
                  <div className="mt-3 border-t border-[#f1f5f9] pt-3">
                    <ActionForm
                      action={updateFeedbackStatus}
                      label="Save triage"
                      pendingLabel="Saving…"
                      variant="quiet"
                      hidden={{ id: row.id }}
                    >
                      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                        <div>
                          <label className={`${label} mb-1`} htmlFor={`status-${row.id}`}>
                            Status
                          </label>
                          <select
                            id={`status-${row.id}`}
                            name="status"
                            defaultValue={row.status}
                            className={compactField}
                          >
                            {statuses.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={`${label} mb-1`} htmlFor={`note-${row.id}`}>
                            Admin note (visible to the reporter)
                          </label>
                          <textarea
                            id={`note-${row.id}`}
                            name="admin_note"
                            defaultValue={row.admin_note ?? ""}
                            maxLength={1000}
                            rows={2}
                            className={field}
                            placeholder="Optional short update for the reporter…"
                          />
                        </div>
                      </div>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
        Admin notes are shown to the reporter in their feedback box. For account
        or support conversations, use{" "}
        <Link href="/admin/support" className="font-medium text-[#1d4ed8] hover:underline">
          Team support inbox
        </Link>
        .
      </p>
    </StaffShell>
  );
}
