import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { formatStamp, getFacultyClasses, getRoster } from "@/lib/staff";
import { summaryToPoints } from "@/lib/notice-summary";

/**
 * Read receipts for one notice.
 *
 * The count on the list screen answers "how many"; this page answers "who".
 * Read rows are written by the student when they open the notice, so the list
 * is evidence of opening the page, not proof of understanding.
 */
export default async function NoticeReceiptsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user, profile } = await requireRole("faculty");

  const { data: notice } = await supabase
    .from("notices")
    .select(
      "id, class_id, title, body, ai_summary, published_at, is_pinned, classes(code, name)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!notice) notFound();

  const classes = await getFacultyClasses(supabase, user.id);
  const owned = classes.find((klass) => klass.id === notice.class_id);
  if (!owned) {
    return (
      <StaffShell
        profile={profile}
        area="Faculty workspace"
        links={facultyLinks}
        groups={facultyGroups}
        title="Notice"
        subtitle="This notice does not belong to a class you teach."
        current="/faculty/notices"
        badge="Faculty"
      >
        <EmptyState title="Not your class">
          Read receipts are visible only to the teacher of the class that
          received the notice.
        </EmptyState>
      </StaffShell>
    );
  }

  const [roster, { data: readRows }] = await Promise.all([
    getRoster(supabase, notice.class_id as string),
    supabase
      .from("notice_reads")
      .select("student_id, read_at")
      .eq("notice_id", id)
      .order("read_at", { ascending: false }),
  ]);

  const reads = new Map(
    ((readRows ?? []) as { student_id: string; read_at: string }[]).map(
      (row) => [row.student_id, row.read_at],
    ),
  );
  const readers = roster.filter((student) => reads.has(student.id));
  const unread = roster.filter((student) => !reads.has(student.id));
  const points = summaryToPoints(notice.ai_summary);

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Read receipts"
      subtitle={`${owned.code} — ${notice.title}`}
      current="/faculty/notices"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Roster" value={roster.length} />
        <Stat
          label="Read"
          value={readers.length}
          tone={readers.length === roster.length ? "good" : "info"}
        />
        <Stat
          label="Not read"
          value={unread.length}
          tone={unread.length > 0 ? "warn" : "good"}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card title="The notice">
          <div className="flex flex-wrap items-center gap-2">
            {notice.is_pinned ? <Badge tone="info">Pinned</Badge> : null}
            <Badge tone="neutral">{owned.code}</Badge>
            <span className="text-[10.5px] text-[#64748b]">
              {formatStamp(notice.published_at)}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-[#475569]">
            {notice.body}
          </p>
          {points.length > 0 ? (
            <div className="mt-3 rounded-xl border border-[#dbe3ee] bg-[#f8fafc] px-3 py-2.5">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
                AI-assisted key points · teacher edited
              </p>
              <ul className="mt-1 space-y-1">
                {points.map((point) => (
                  <li
                    key={point}
                    className="text-[11.5px] leading-relaxed text-[#475569]"
                  >
                    • {point}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Link
            href="/faculty/notices"
            className="mt-4 inline-block text-[11.5px] font-medium text-[#1d4ed8]"
          >
            ← Back to notices
          </Link>
        </Card>

        <Card title={`Not read yet (${unread.length})`}>
          {unread.length === 0 ? (
            <p className="text-[12px] leading-relaxed text-[#475569]">
              Everyone on the roster has opened this notice.
            </p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {unread.map((student) => (
                <li
                  key={student.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-[#1e293b]">
                      {student.full_name ?? "Student"}
                    </p>
                    <p className="tabular truncate text-[10.5px] text-[#64748b]">
                      {student.student_no ?? student.email}
                    </p>
                  </div>
                  <Badge tone="warn">Unread</Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
            A read row is written when the student opens the notice. It is not a
            delivery guarantee and nothing chases them automatically.
          </p>
        </Card>
      </div>

      {readers.length > 0 ? (
        <div className="mt-5">
          <Card title={`Read (${readers.length})`}>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {readers.map((student) => (
                <li
                  key={student.id}
                  className="rounded-lg border border-[#e5e7eb] px-2.5 py-2"
                >
                  <p className="truncate text-[11.5px] font-medium text-[#1e293b]">
                    {student.full_name ?? "Student"}
                  </p>
                  <p className="tabular text-[10px] text-[#64748b]">
                    {formatStamp(reads.get(student.id) ?? null)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}
    </StaffShell>
  );
}
