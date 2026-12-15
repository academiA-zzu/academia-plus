import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { Badge, EmptyState, StudentShell } from "@/components/StudentShell";
import { MarkAllReadButton } from "./MarkAllReadButton";
import { getLocale } from "@/lib/locale";
import { dateLocale, translate } from "@/lib/i18n";

const kindIcon: Record<string, string> = {
  quiz: "M9 12l2 2 4-4M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  notice:
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  attendance:
    "M9 12.5l2 2 4-4.5M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  leave:
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5",
  support: "M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-4.2A8.4 8.4 0 1 1 21 11.5z",
  document: "M12 9v4m0 4h.01M12 3l9 16H3z",
};

export default async function NotificationsPage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, kind, title, body, link, is_read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const unread = (notifications ?? []).filter((n) => !n.is_read).length;

  return (
    <StudentShell
      profile={profile}
      current="/student/notifications"
      title={t("Alerts")}
      subtitle={t(
        "Leave decisions, quiz deadlines and attendance warnings in one place.",
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-[11px] text-[#64748b]">
            {t(
              (notifications?.length ?? 0) === 1 ? "{n} alert" : "{n} alerts",
              { n: notifications?.length ?? 0 },
            )}
          </p>
          {unread > 0 ? (
            <Badge tone="info">{t("{n} unread", { n: unread })}</Badge>
          ) : null}
        </div>
        {unread > 0 ? <MarkAllReadButton /> : null}
      </div>

      {!notifications || notifications.length === 0 ? (
        <EmptyState title={t("No alerts yet")}>
          {t(
            "When something needs your attention — a closing quiz, a new notice, a leave decision — it will appear here.",
          )}
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`relative flex gap-3 overflow-hidden rounded-[14px] border p-3.5 ${
                n.is_read
                  ? "border-[#e8ebef] bg-[#ffffff]"
                  : "border-[#93c5fd] bg-[#eff6ff] shadow-[0_14px_30px_-24px_rgba(29,78,216,0.65)]"
              }`}
            >
              {!n.is_read ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 start-0 w-1 bg-[#1d4ed8]"
                />
              ) : null}
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${
                  n.is_read
                    ? "bg-[#f1f5f9] text-[#64748b]"
                    : "bg-[#eff6ff] text-[#1d4ed8]"
                }`}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d={kindIcon[n.kind] ?? kindIcon.notice} />
                </svg>
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={`text-[12.5px] text-[#1e293b] ${n.is_read ? "font-medium" : "font-semibold"}`}
                  >
                    {n.title}
                  </p>
                  {!n.is_read ? (
                    <span className="rounded-full bg-[#1d4ed8] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                      {t("New")}
                    </span>
                  ) : null}
                  <span className="text-[9.5px] uppercase tracking-[0.12em] text-[#64748b]">
                    {n.kind}
                  </span>
                </div>
                {n.body ? (
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#475569]">
                    {n.body}
                  </p>
                ) : null}
                <p className="mt-1.5 flex items-center gap-2 text-[10.5px] text-[#64748b]">
                  {new Date(n.created_at).toLocaleString(dateLocale(locale), {
                    timeZone: "Asia/Shanghai",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {n.link ? (
                    <>
                      <span className="text-[#d5dae1]">·</span>
                      <Link
                        href={n.link}
                        className="font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
                      >
                        {t("Open")}
                      </Link>
                    </>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </StudentShell>
  );
}
