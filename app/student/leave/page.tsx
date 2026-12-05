import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { LeaveForm } from "./LeaveForm";

export default async function LeavePage() {
  const { supabase, user, profile } = await requireRole("student");

  const [{ data: memberships }, { data: requests }] = await Promise.all([
    supabase
      .from("class_members")
      .select("classes(id, code, name)")
      .eq("student_id", user.id),
    supabase
      .from("leave_requests")
      .select(
        "id, type, from_date, to_date, reason, status, review_note, created_at",
      )
      .eq("student_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const classes = (memberships ?? [])
    .map(
      (m) =>
        m.classes as unknown as {
          id: string;
          code: string;
          name: string;
        } | null,
    )
    .filter((c): c is { id: string; code: string; name: string } => Boolean(c));

  return (
    <StudentShell
      profile={profile}
      current="/student/leave"
      title="Leave & documents"
      subtitle="Submit a request, attach the evidence, and follow the decision."
    >
      <Card title="New request">
        <div className="mb-4 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <a
            href="/student/documents/certificate"
            className="rounded-lg bg-[#0b4a8f] px-3 py-2 text-xs font-medium text-white"
          >
            Download enrolment certificate
          </a>
          <a
            href="/student/documents/marksheet"
            className="rounded-lg border border-[#0b4a8f] px-3 py-2 text-xs font-medium text-[#0b4a8f]"
          >
            Download marksheet
          </a>
        </div>
        <LeaveForm classes={classes} />
      </Card>

      <div className="mt-6">
        <Card title="Your requests">
          {!requests || requests.length === 0 ? (
            <EmptyState title="No requests yet">
              Submitted requests will show their review status here.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-slate-100">
              {requests.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium capitalize">
                      {r.type} leave · {r.from_date} → {r.to_date}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        r.status === "approved"
                          ? "bg-emerald-50 text-emerald-700"
                          : r.status === "rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{r.reason}</p>
                  {r.review_note ? (
                    <p className="mt-1 text-xs text-slate-500">
                      Reviewer: {r.review_note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </StudentShell>
  );
}
