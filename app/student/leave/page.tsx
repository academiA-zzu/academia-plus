import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { LeaveForm } from "./LeaveForm";
import { ActionButton } from "@/components/StaffForms";
import { cancelLeave } from "./actions";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

function DocIcon({ kind }: { kind: "certificate" | "marksheet" | "form" }) {
  const paths = {
    certificate:
      "M7 3h10a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1ZM9 8h6M9 12h6M9 16h3",
    marksheet: "M6 3h9l4 4v14H6zM15 3v5h4M9 12h6M9 16h6M9 8h2",
    form: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  } as const;

  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

export default async function LeavePage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const [{ data: memberships }, { data: requests }, { data: attachmentRows }] =
    await Promise.all([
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
      supabase
        .from("documents")
        .select("id, leave_request_id, file_name, ai_status, ai_extract")
        .eq("owner_id", user.id)
        .not("leave_request_id", "is", null),
    ]);

  const attachments = (attachmentRows ?? []) as {
    id: string;
    leave_request_id: string | null;
    file_name: string;
    ai_status: string;
    ai_extract: Record<string, unknown> | null;
  }[];
  const attachmentsFor = (leaveId: string) =>
    attachments.filter((doc) => doc.leave_request_id === leaveId);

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

  const downloadCards = [
    {
      kind: "certificate" as const,
      href: "/student/documents/certificate",
      title: t("Enrolment certificate"),
      line: t("Live PDF with your name, roll, university and attendance."),
      action: t("Download"),
    },
    {
      kind: "marksheet" as const,
      href: "/student/documents/marksheet",
      title: t("Marksheet"),
      line: t("Published results only; states honestly when none exist."),
      action: t("Download"),
    },
    {
      kind: "form" as const,
      href: "/forms/leave-request.pdf",
      title: t("Leave request form"),
      line: t("The official blank form. Print, sign, then upload it below."),
      action: t("Open PDF"),
    },
  ];

  return (
    <StudentShell
      profile={profile}
      current="/student/leave"
      title={t("Leave & documents")}
      subtitle={t(
        "Submit a request, attach the evidence, and follow the decision.",
      )}
    >
      {/* Leave evidence is not identity evidence: the passport, visa and permit
          scans live on Profile, and without this line a student hunting for
          their passport upload had to guess that Profile was the place. */}
      <p className="mb-3 text-[11.5px] leading-relaxed text-[#475569]">
        <Link
          href="/student/profile"
          className="font-medium text-[#1d4ed8] underline"
        >
          {t("Manage passport, visa and residence permit in Profile")}
        </Link>
      </p>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {downloadCards.map((doc) => (
          <a
            key={doc.kind}
            href={doc.href}
            className="group flex flex-col rounded-[14px] border border-[#e5e7eb] bg-[#ffffff] p-4 transition hover:-translate-y-px hover:border-[#cbd5e1] hover:shadow-[0_14px_28px_-22px_rgba(20,37,61,0.5)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#f1f5f9] text-[#1d4ed8] transition group-hover:bg-[#0b1526] group-hover:text-[#bfdbfe]">
              <DocIcon kind={doc.kind} />
            </span>
            <span className="mt-3 text-[13px] font-medium text-[#1e293b]">
              {doc.title}
            </span>
            <span className="mt-1 flex-1 text-[11px] leading-relaxed text-[#64748b]">
              {doc.line}
            </span>
            <span className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#1d4ed8]">
              {doc.action} →
            </span>
          </a>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title={t("New leave request")}>
          <LeaveForm classes={classes} />
        </Card>

        <Card title={t("Before you submit")}>
          <ol className="space-y-3">
            {[
              t(
                "Download the official form and fill it in by hand or on screen.",
              ),
              t(
                "Attach a PDF, JPEG or PNG — a scan, the signed form or a clear photograph.",
              ),
              t("Submit the request here before the first day of absence."),
              t(
                "The decision appears under “Your requests”; your teacher may add a note.",
              ),
            ].map((line, index) => (
              <li key={line} className="flex gap-3">
                <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d5dae1] text-[10px] font-semibold text-[#92400e]">
                  {index + 1}
                </span>
                <span className="text-[12px] leading-relaxed text-[#475569]">
                  {line}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-xl border border-[#efe4c8] bg-[#fdf8ec] px-3 py-2.5 text-[11px] leading-relaxed text-[#92400e]">
            {t(
              "Medical evidence can be a PDF, JPEG or PNG. The file is stored privately and shared only with the reviewer.",
            )}
          </p>
        </Card>
      </div>

      <div className="mt-4">
        <Card title={t("Your requests")}>
          {!requests || requests.length === 0 ? (
            <EmptyState title={t("No requests yet")}>
              {t("Submitted requests will show their review status here.")}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#eef0f3]">
              {requests.map((r) => (
                <li key={r.id} className="py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-medium capitalize text-[#1e293b]">
                      {t(r.type.charAt(0).toUpperCase() + r.type.slice(1))}{" "}
                      {t("leave")} · {r.from_date} → {r.to_date}
                    </p>
                    <Badge
                      tone={
                        r.status === "approved"
                          ? "good"
                          : r.status === "rejected"
                            ? "bad"
                            : "warn"
                      }
                    >
                      {t(r.status.charAt(0).toUpperCase() + r.status.slice(1))}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#475569]">
                    {r.reason}
                  </p>
                  {attachmentsFor(r.id).length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      {attachmentsFor(r.id).map((doc) => (
                        <a
                          key={doc.id}
                          href={`/student/documents/${doc.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-[#dbe3ee] bg-[#f8fafc] px-2.5 py-1 text-[10.5px] font-medium text-[#1d4ed8] hover:border-[#93c5fd]"
                        >
                          {doc.file_name}
                          {doc.ai_status === "flagged" ? " · review note" : ""}
                        </a>
                      ))}
                    </div>
                  ) : null}
                  {r.review_note ? (
                    <p className="mt-1.5 rounded-lg bg-[#f8fafc] px-2.5 py-1.5 text-[11px] text-[#64748b]">
                      {t("Reviewer:")} {r.review_note}
                    </p>
                  ) : null}
                  {r.status === "pending" ? (
                    <div className="mt-1.5">
                      <ActionButton
                        action={cancelLeave}
                        label="Withdraw"
                        pendingLabel="Withdrawing…"
                        tone="quiet"
                        confirm="Withdraw this leave request and delete its evidence?"
                        hidden={{ id: r.id }}
                      />
                    </div>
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
