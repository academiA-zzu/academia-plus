import { requireRole } from "@/lib/auth";
import { EmptyState, StudentShell } from "@/components/StudentShell";
import { NoticeCard } from "./NoticeCard";

export default async function NoticesPage() {
  const { supabase, user, profile } = await requireRole("student");

  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", user.id);
  const classIds = (memberships ?? []).map((m) => m.class_id);

  const { data: notices } = classIds.length
    ? await supabase
        .from("notices")
        .select("id, title, body, published_at, is_pinned, classes(code, name)")
        .in("class_id", classIds)
        .order("is_pinned", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const { data: reads } = await supabase
    .from("notice_reads")
    .select("notice_id")
    .eq("student_id", user.id);
  const readIds = new Set((reads ?? []).map((r) => r.notice_id));

  return (
    <StudentShell
      profile={profile}
      current="/student/notices"
      title="Notices"
      subtitle="Class announcements, with read receipts so nothing is missed."
    >
      {!notices || notices.length === 0 ? (
        <EmptyState title="No notices yet">
          When your teacher publishes an announcement for one of your classes it
          will appear here.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {notices.map((notice) => (
            <NoticeCard
              key={notice.id}
              id={notice.id}
              title={notice.title}
              body={notice.body}
              publishedAt={notice.published_at}
              pinned={notice.is_pinned}
              read={readIds.has(notice.id)}
            />
          ))}
        </div>
      )}
    </StudentShell>
  );
}
