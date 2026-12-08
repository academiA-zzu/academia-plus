import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, field, label } from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { formatStamp, getFacultyClasses } from "@/lib/staff";
import {
  deleteNoticeForm,
  publishNotice,
  toggleNoticePinForm,
} from "../actions";

export default async function FacultyNoticesPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const classIds = classes.map((klass) => klass.id);

  const { data: noticeRows } = classIds.length
    ? await supabase
        .from("notices")
        .select("id, class_id, title, body, is_pinned, published_at, author_id")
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
                        <p className="tabular mt-2 text-[10.5px] text-[#64748b]">
                          {classes.find((klass) => klass.id === notice.class_id)
                            ?.code ?? "Class"}{" "}
                          · {formatStamp(notice.published_at)} · {reads} of{" "}
                          {total} read
                        </p>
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
            {classes.length === 0 ? (
              <p className="text-[12px] leading-relaxed text-[#64748b]">
                You need a class before you can publish.
              </p>
            ) : (
              <ActionForm
                action={publishNotice}
                label="Publish"
                pendingLabel="Publishing…"
              >
                <label className={label} htmlFor="notice-class">
                  Class
                </label>
                <select
                  id="notice-class"
                  name="class_id"
                  className={field}
                  required
                >
                  {classes.map((klass) => (
                    <option key={klass.id} value={klass.id}>
                      {klass.code} — {klass.name}
                    </option>
                  ))}
                </select>

                <label className={`${label} mt-3`} htmlFor="notice-title">
                  Title
                </label>
                <input
                  id="notice-title"
                  name="title"
                  required
                  minLength={3}
                  maxLength={120}
                  placeholder="Midterm room change"
                  className={field}
                />

                <label className={`${label} mt-3`} htmlFor="notice-body">
                  Notice
                </label>
                <textarea
                  id="notice-body"
                  name="body"
                  required
                  minLength={10}
                  rows={6}
                  placeholder="Write what changed, when it applies, and what students should do."
                  className={`${field} resize-y`}
                />

                <label className="mt-3 flex items-center gap-2 text-[11.5px] text-[#475569]">
                  <input
                    type="checkbox"
                    name="pinned"
                    className="h-3.5 w-3.5 accent-[#1d4ed8]"
                  />
                  Pin to the top of the class list
                </label>
              </ActionForm>
            )}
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
