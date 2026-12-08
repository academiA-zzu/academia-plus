import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, field, label } from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { formatStamp, getFacultyClasses } from "@/lib/staff";
import {
  deleteNoticeForm,
  toggleNoticePinForm,
} from "../actions";
import { NoticeComposer } from "./NoticeComposer";
import { summaryToPoints } from "@/lib/notice-summary";
import Link from "next/link";

export default async function FacultyNoticesPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const classIds = classes.map((klass) => klass.id);

  const { data: noticeRows } = classIds.length
    ? await supabase
        .from("notices")
        .select(
          "id, class_id, title, body, ai_summary, is_pinned, published_at, author_id",
        )
        .in("class_id", classIds)
        .order("is_pinned", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(40)
    : { data: [] as Record<string, unknown>[] };

  const notices = (noticeRows ?? []) as {
    id: string;
    class_id: string;
    title: string;
    body: string;
    ai_summary: string | null;
    is_pinned: boolean;
    published_at: string;
    author_id: string | null;
  }[];

  const { data: readRows } = notices.length
    ? await supabase
        .from("notice_reads")
        .select("notice_id")
        .in(
          "notice_id",
          notices.map((notice) => notice.id),
        )
    : { data: [] as { notice_id: string }[] };

  const readsByNotice = new Map<string, number>();
  for (const row of (readRows ?? []) as { notice_id: string }[]) {
    readsByNotice.set(
      row.notice_id,
      (readsByNotice.get(row.notice_id) ?? 0) + 1,
    );
  }

  const rosterSize = (classId: string) =>
    classes.find((klass) => klass.id === classId)?.students ?? 0;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Notices"
      subtitle="One notice reaches every student on the class roster, and its read count is shown to you."
      current="/faculty/notices"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Published"
          value={notices.length}
          hint="Across your classes"
        />
        <Stat
          label="Pinned"
          value={notices.filter((notice) => notice.is_pinned).length}
          hint="Stay at the top"
        />
        <Stat
          label="Classes reached"
          value={new Set(notices.map((notice) => notice.class_id)).size}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card title="Published notices">
          {notices.length === 0 ? (
            <EmptyState title="No notice yet">
              Write the first one on the right. Students see it in their notices
              screen the moment it is published.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {notices.map((notice) => {
                const total = rosterSize(notice.class_id);
                const reads = readsByNotice.get(notice.id) ?? 0;
                return (
                  <li key={notice.id} className="py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13.5px] font-semibold leading-snug text-[#0f172a]">
                            {notice.title}
                          </p>
                          {notice.is_pinned ? (
                            <Badge tone="info">Pinned</Badge>
                          ) : null}
                          {notice.author_id === user.id ? null : (
                            <Badge tone="neutral">Co-teacher</Badge>
                          )}
                        </div>
                        <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-[#475569]">
                          {notice.body}
                        </p>
                        {notice.ai_summary ? (
                          <div className="mt-2 rounded-lg border border-[#dbe3ee] bg-[#f8fafc] px-2.5 py-2">
                            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
                              AI-assisted key points · teacher edited
                            </p>
                            <ul className="mt-1 space-y-0.5">
                              {summaryToPoints(notice.ai_summary).map(
                                (point) => (
                                  <li
                                    key={point}
                                    className="text-[11px] leading-relaxed text-[#475569]"
                                  >
                                    • {point}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        ) : null}
                        <p className="tabular mt-2 text-[10.5px] text-[#64748b]">
                          {classes.find((klass) => klass.id === notice.class_id)
                            ?.code ?? "Class"}{" "}
                          · {formatStamp(notice.published_at)} · {reads} of{" "}
                          {total} read
                        </p>
                        <Link
                          href={`/faculty/notices/${notice.id}`}
                          className="mt-1 inline-block text-[10.5px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
                        >
                          Who has and has not read it
                        </Link>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <ActionButton
                          action={toggleNoticePinForm}
                          label={notice.is_pinned ? "Unpin" : "Pin"}
                          hidden={{ notice_id: notice.id }}
                        />
                        <ActionButton
                          action={deleteNoticeForm}
                          label="Withdraw"
                          tone="danger"
                          confirm="Withdraw this notice from every student?"
                          hidden={{ notice_id: notice.id }}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Publish a notice">
            <NoticeComposer
              classes={classes.map((klass) => ({
                id: klass.id,
                code: klass.code,
                name: klass.name,
              }))}
            />
          </Card>

          <Card title="Read counts">
            <p className="text-[11.5px] leading-relaxed text-[#64748b]">
              A read count is students who opened the notice divided by the
              roster at the time you look. It is not a delivery guarantee — a
              student who never opens AcademiA+ is not counted, and nothing here
              chases them automatically.
            </p>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
