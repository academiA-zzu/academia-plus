import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { EmptyState, StudentShell } from "@/components/StudentShell";
import { MarkAllReadButton } from "./MarkAllReadButton";

export default async function NotificationsPage() {
  const { supabase, user, profile } = await requireRole("student");
  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, kind, title, body, link, is_read, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <StudentShell
      profile={profile}
      current="/student/notifications"
      title="Alerts"
      subtitle="Leave decisions, quiz scores and attendance warnings in one place."
    >
      <div className="mb-3 flex justify-end">
        <MarkAllReadButton />
      </div>

      {!notifications || notifications.length === 0 ? (
        <EmptyState title="No alerts yet">
          When something needs your attention it will appear here.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-3 ${
                n.is_read
                  ? "border-slate-200 bg-white"
                  : "border-blue-200 bg-blue-50/50"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{n.title}</p>
                <span className="text-[11px] uppercase text-slate-400">
                  {n.kind}
                </span>
              </div>
              {n.body ? (
                <p className="mt-1 text-sm text-slate-600">{n.body}</p>
              ) : null}
              <p className="mt-1 text-xs text-slate-400">
                {new Date(n.created_at).toLocaleString()}
                {n.link ? (
                  <>
                    {" · "}
                    <Link href={n.link} className="text-[#0b4a8f] underline">
                      Open
                    </Link>
                  </>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      )}
    </StudentShell>
  );
}
