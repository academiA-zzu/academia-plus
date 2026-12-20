import { requireRole } from "@/lib/auth";
import { Badge, EmptyState, StudentShell } from "@/components/StudentShell";
import { NoticeCard } from "./NoticeCard";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function NoticesPage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const [{ data: memberships }, { data: reads }] = await Promise.all([
    supabase
      .from("class_members")
      .select("class_id")
      .eq("student_id", user.id),
    supabase
      .from("notice_reads")
      .select("notice_id")
      .eq("student_id", user.id),
  ]);
  const classIds = (memberships ?? []).map((m) => m.class_id);

  const { data: notices } = classIds.length
    ? await supabase
        .from("notices")
        .select(
          "id, title, body, ai_summary, published_at, is_pinned, classes(code, name)",
        )
        .in("class_id", classIds)
        .order("is_pinned", { ascending: false })
        .order("published_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const readIds = new Set((reads ?? []).map((r) => r.notice_id));
  const unread = (notices ?? []).filter((n) => !readIds.has(n.id)).length;

  return (
    <StudentShell
      profile={profile}
      current="/student/notices"
      title={t("Notices")}
      subtitle={t(
        "Class announcements, with read receipts so nothing is missed.",
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] text-[#64748b]">
          {t("{n} published", { n: notices?.length ?? 0 })}
        </p>
        {unread > 0 ? (
          <Badge tone="info">{t("{n} unread", { n: unread })}</Badge>
        ) : null}
      </div>

      {!notices || notices.length === 0 ? (
        <EmptyState title={t("No notices yet")}>
          {t(
            "When your teacher publishes an announcement for one of your classes it will appear here.",
          )}
        </EmptyState>
      ) : (
        <div className="space-y-2.5">
          {notices.map((notice) => (
            <NoticeCard
              key={notice.id}
              id={notice.id}
              title={notice.title}
              body={notice.body}
              summary={notice.ai_summary}
              publishedAt={notice.published_at}
              pinned={notice.is_pinned}
              read={readIds.has(notice.id)}
              course={
                (notice.classes as unknown as { code: string } | null)?.code ??
                null
              }
            />
          ))}
        </div>
      )}
    </StudentShell>
  );
}
