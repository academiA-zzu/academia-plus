import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, field, label } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import {
  formatDay,
  formatStamp,
  getFacultyClasses,
  getLeaveQueue,
} from "@/lib/staff";
import { reviewLeave } from "../actions";
import { reportFromExtract, riskTone } from "@/lib/document-integrity";

const statusTone = {
  pending: "warn",
  approved: "good",
  rejected: "bad",
  needs_info: "info",
} as const;

export default async function FacultyLeavePage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const queue = await getLeaveQueue(
    supabase,
    user.id,
    classes.map((klass) => klass.id),
  );

  const leaveIds = queue.map((row) => row.id);
  const { data: documentRows } = leaveIds.length
    ? await supabase
        .from("documents")
        .select(
          "id, leave_request_id, file_name, mime_type, size_bytes, sha256, ai_status, ai_extract",
        )
        .in("leave_request_id", leaveIds)
    : { data: [] as Record<string, unknown>[] };

  const documents = (documentRows ?? []) as {
    id: string;
    leave_request_id: string;
    file_name: string;
    mime_type: string | null;
    size_bytes: number | null;
    sha256: string | null;
    ai_status: string;
    ai_extract: Record<string, unknown> | null;
  }[];
  const docsFor = (leaveId: string) =>
    documents.filter((doc) => doc.leave_request_id === leaveId);

  const pending = queue.filter((row) => row.status === "pending");
  const decided = queue.filter((row) => row.status !== "pending");

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Leave"
      subtitle="Requests from the students you teach, with their PDF attached. A decision is visible to the student immediately."
      current="/faculty/leave"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Waiting"
          value={pending.length}
          tone={pending.length > 0 ? "warn" : "good"}
          hint="Needs a decision"
        />
        <Stat
          label="Approved"
          value={queue.filter((row) => row.status === "approved").length}
        />
        <Stat
          label="Declined"
          value={
            queue.filter(
              (row) => row.status === "rejected" || row.status === "needs_info",
            ).length
          }
        />
      </div>

      <div className="mt-5 space-y-5">
        <Card title="Waiting for you">
          {pending.length === 0 ? (
            <EmptyState title="Nothing is waiting">
              When a student submits leave for a class you teach, it appears
              here with the dates, the reason and any PDF they attached.
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {pending.map((request) => {
                const docs = docsFor(request.id);
                return (
                  <li
                    key={request.id}
                    className="rounded-xl border border-[#e5e7eb] px-4 py-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[13px] font-semibold text-[#0f172a]">
                          {request.student?.full_name ?? "Student"}
                        </p>
                        <p className="tabular text-[10.5px] text-[#64748b]">
                          {request.student?.student_no ??
                            request.student?.email}{" "}
                          · {request.class_code ?? "No class"} ·{" "}
                          {formatStamp(request.created_at)}
                        </p>
                      </div>
                      <Badge tone={statusTone.pending}>
                        {request.type} leave
                      </Badge>
                    </div>

                    <dl className="mt-3 grid gap-2 text-[11.5px] sm:grid-cols-3">
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-[#64748b]">
                          From
                        </dt>
                        <dd className="tabular font-medium text-[#334155]">
                          {formatDay(request.from_date)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-[#64748b]">
                          To
                        </dt>
                        <dd className="tabular font-medium text-[#334155]">
                          {formatDay(request.to_date)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-[#64748b]">
                          Attachment
                        </dt>
                        <dd className="text-[11.5px] font-medium">
                          {docs.length === 0 ? (
                            <span className="text-[#64748b]">None</span>
                          ) : (
                            docs.map((doc) => (
                              <a
                                key={doc.id}
                                href={`/faculty/documents/${doc.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="mr-2 text-[#1d4ed8] hover:underline"
                              >
                                {doc.file_name}
                              </a>
                            ))
                          )}
                        </dd>
                      </div>
                    </dl>

                    {docs.map((doc) => {
                      const report = reportFromExtract(doc.ai_extract);
                      if (!report) return null;
                      return (
                        <div
                          key={`check-${doc.id}`}
                          className="mt-3 rounded-lg border border-[#e5e7eb] bg-[#fbfcfe] px-3 py-2.5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={riskTone(report.risk)}>
                              Pre-check {report.risk}/100
                            </Badge>
                            <span className="text-[10.5px] text-[#64748b]">
                              Deterministic checks only. A human decides.
                            </span>
                          </div>
                          {report.flags.length === 0 ? (
                            <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569]">
                              No duplicate, metadata or date warning was raised.
                              That is not a certificate of authenticity.
                            </p>
                          ) : (
                            <ul className="mt-1.5 space-y-1.5">
                              {report.flags.map((flag) => (
                                <li
                                  key={`${doc.id}-${flag.code}`}
                                  className="text-[11px] leading-relaxed text-[#475569]"
                                >
                                  <span
                                    className={`font-semibold ${
                                      flag.severity === "high"
                                        ? "text-[#b91c1c]"
                                        : flag.severity === "warn"
                                          ? "text-[#92400e]"
                                          : "text-[#1d4ed8]"
                                    }`}
                                  >
                                    {flag.label}.
                                  </span>{" "}
                                  {flag.detail}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}

                    <p className="mt-3 whitespace-pre-line rounded-lg bg-[#f8fafc] px-3 py-2.5 text-[12px] leading-relaxed text-[#334155]">
                      {request.reason}
                    </p>

                    <div className="mt-3 border-t border-[#f1f5f9] pt-3">
                      <ActionForm
                        action={reviewLeave}
                        label="Save decision"
                        pendingLabel="Saving…"
                        hidden={{ id: request.id }}
                      >
                        <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                          <div>
                            <label
                              className={label}
                              htmlFor={`decision-${request.id}`}
                            >
                              Decision
                            </label>
                            <select
                              id={`decision-${request.id}`}
                              name="decision"
                              className={field}
                              defaultValue="approved"
                            >
                              <option value="approved">Approve</option>
                              <option value="rejected">Decline</option>
                              <option value="needs_info">Ask for more</option>
                            </select>
                          </div>
                          <div>
                            <label
                              className={label}
                              htmlFor={`note-${request.id}`}
                            >
                              Note to the student
                            </label>
                            <input
                              id={`note-${request.id}`}
                              name="note"
                              placeholder="Required unless you approve"
                              className={field}
                            />
                          </div>
                        </div>
                      </ActionForm>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Decided">
          {decided.length === 0 ? (
            <p className="text-[12.5px] leading-relaxed text-[#64748b]">
              No decision has been recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb]">
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Student
                    </th>
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Dates
                    </th>
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Status
                    </th>
                    <th className="pb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {decided.map((request) => (
                    <tr
                      key={request.id}
                      className="border-b border-[#f1f5f9] last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <p className="text-[12px] font-medium text-[#1e293b]">
                          {request.student?.full_name ?? "Student"}
                        </p>
                        <p className="tabular text-[10px] text-[#64748b]">
                          {request.class_code ?? "—"}
                        </p>
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                        {formatDay(request.from_date)} →{" "}
                        {formatDay(request.to_date)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          tone={
                            statusTone[
                              request.status as keyof typeof statusTone
                            ] ?? "neutral"
                          }
                        >
                          {request.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-[11px] text-[#64748b]">
                        {request.review_note ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
