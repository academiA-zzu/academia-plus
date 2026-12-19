import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { StudentShell } from "@/components/StudentShell";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import {
  adminGroups,
  adminLinks,
  facultyGroups,
  facultyLinks,
} from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { submitFeedback } from "./actions";

type FeedbackRow = {
  id: string;
  category: string;
  subject: string;
  body: string;
  page_path: string | null;
  status: string;
  admin_note: string | null;
  created_at: string;
};

const statusTone = {
  open: "warn",
  reviewing: "info",
  resolved: "good",
  closed: "neutral",
} as const;

/**
 * Feedback / bug box for every signed-in user.
 * A person only ever reads their own submissions through RLS.
 */
export default async function FeedbackPage() {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user) redirect("/signin?next=/feedback");
  if (!profile) redirect("/no-profile");

  const { data, error } = await supabase
    .from("feedback_reports")
    .select(
      "id, category, subject, body, page_path, status, admin_note, created_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  const rows = (data ?? []) as FeedbackRow[];

  const content = (
    <>
      {error ? (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
          Feedback storage is not enabled yet. Run{" "}
          <code>db/admin-operations.sql</code> in the Supabase SQL Editor, then
          reload. ({error.message})
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card title="Send feedback or report a bug">
          <ActionForm
            action={submitFeedback}
            label="Send feedback"
            pendingLabel="Sending…"
          >
            <label className={label} htmlFor="feedback-category">
              Category
            </label>
            <select
              id="feedback-category"
              name="category"
              defaultValue="bug"
              className={field}
            >
              <option value="bug">Bug report</option>
              <option value="idea">Feature idea</option>
              <option value="other">Other</option>
            </select>

            <label className={`${label} mt-3`} htmlFor="feedback-subject">
              Subject
            </label>
            <input
              id="feedback-subject"
              name="subject"
              required
              minLength={3}
              maxLength={140}
              className={field}
              placeholder="Short summary"
            />

            <label className={`${label} mt-3`} htmlFor="feedback-body">
              Details
            </label>
            <textarea
              id="feedback-body"
              name="body"
              required
              minLength={5}
              maxLength={2000}
              rows={5}
              className={field}
              placeholder="What happened, what did you expect, and can you reproduce it?"
            />

            <label className={`${label} mt-3`} htmlFor="feedback-path">
              Page path (optional)
            </label>
            <input
              id="feedback-path"
              name="page_path"
              maxLength={300}
              className={field}
              placeholder="/student/attendance"
            />

            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              The platform administrator sees your account metadata with the
              report, but never your phone number or identity documents. The
              admin note below is shared with you when they triage it.
            </p>
          </ActionForm>
        </Card>

        <Card title="Your recent feedback">
          {rows.length === 0 ? (
            <EmptyState title="No feedback sent yet">
              Reports you submit appear here with their triage status, newest
              first.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {rows.map((row) => (
                <li key={row.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] font-medium text-[#1e293b]">
                      {row.subject}
                    </p>
                    <Badge
                      tone={
                        statusTone[row.status as keyof typeof statusTone] ??
                        "neutral"
                      }
                    >
                      {row.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                    {row.category} · {formatStamp(row.created_at)}
                    {row.page_path ? ` · ${row.page_path}` : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-[#475569]">
                    {row.body}
                  </p>
                  {row.admin_note ? (
                    <p className="mt-1.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-2.5 py-2 text-[11px] leading-relaxed text-[#334155]">
                      <span className="font-semibold">Admin note:</span>{" "}
                      {row.admin_note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );

  if (profile.role === "student") {
    return (
      <StudentShell
        profile={profile}
        current="/feedback"
        title="Feedback & bug box"
        subtitle="Tell the platform team about a problem or idea. Only you and the platform administrator can read your report."
      >
        {content}
      </StudentShell>
    );
  }

  if (profile.role === "admin") {
    return (
      <StaffShell
        profile={profile}
        area="Administration"
        links={adminLinks}
        groups={adminGroups}
        title="Feedback & bug box"
        subtitle="Send a platform report, or open the admin inbox from the navigation."
        current="/feedback"
        badge="Administrator"
      >
        {content}
      </StaffShell>
    );
  }

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Feedback & bug box"
      subtitle="Tell the platform team about a problem or idea. Only you and the platform administrator can read your report."
      current="/feedback"
      badge="Faculty"
    >
      {content}
    </StaffShell>
  );
}
