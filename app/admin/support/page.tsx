import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, compactField, field, label } from "@/components/ui";
import { SupportChat } from "@/components/SupportChat";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { supportSnapshot } from "@/app/support/actions";
import { formatStamp } from "@/lib/staff";
import { deleteCannedReply, saveCannedReply } from "./actions";

type SupportMessageRow = {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  read_by_admin_at: string | null;
  sender_id: string;
  profiles: {
    full_name: string | null;
    email: string;
    student_no: string | null;
  } | null;
};

type Thread = {
  user_id: string;
  last_body: string;
  last_at: string;
  profile: SupportMessageRow["profiles"];
  total: number;
  unread: number;
};

/** Every support thread, with search, unread filter and the live chat. */
export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string; q?: string; filter?: string }>;
}) {
  const params = await searchParams;
  const q = String(params.q ?? "").trim().slice(0, 80);
  const filter = params.filter === "unread" ? "unread" : "all";
  const withParam = params.with;
  const { supabase, user, profile } = await requireRole("admin");

  const { data: messageData, error } = await supabase
    .from("support_messages")
    .select(
      "id, user_id, body, created_at, read_by_admin_at, sender_id, profiles!support_messages_user_id_fkey(full_name, email, student_no)",
    )
    .order("created_at", { ascending: false })
    .limit(1000);

  const allThreads = new Map<string, Thread>();
  for (const row of (messageData ?? []) as unknown as SupportMessageRow[]) {
    const existing = allThreads.get(row.user_id);
    const unread =
      row.sender_id !== user.id && !row.read_by_admin_at ? 1 : 0;
    if (!existing) {
      allThreads.set(row.user_id, {
        user_id: row.user_id,
        last_body: row.body,
        last_at: row.created_at,
        profile: row.profiles,
        total: 1,
        unread,
      });
    } else {
      existing.total += 1;
      existing.unread += unread;
    }
  }

  const needle = q.toLowerCase();
  const threads = Array.from(allThreads.values()).filter((thread) => {
    if (filter === "unread" && thread.unread === 0) return false;
    if (!needle) return true;
    return [
      thread.profile?.full_name,
      thread.profile?.email,
      thread.profile?.student_no,
      thread.last_body,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(needle));
  });

  const selectedId =
    withParam ??
    threads[0]?.user_id ??
    allThreads.keys().next().value ??
    user.id;
  const snapshot = await supportSnapshot(selectedId);
  const selected = allThreads.get(selectedId);

  const { data: cannedData, error: cannedError } = await supabase
    .from("support_canned_replies")
    .select("id, title, body")
    .order("title");
  const cannedReplies = (cannedData ?? []) as {
    id: string;
    title: string;
    body: string;
  }[];

  const unreadMessages = Array.from(allThreads.values()).reduce(
    (sum, thread) => sum + thread.unread,
    0,
  );
  const waitingThreads = Array.from(allThreads.values()).filter(
    (thread) => thread.unread > 0,
  ).length;

  const threadHref = (userId: string, nextFilter = filter) => {
    const query = new URLSearchParams({ with: userId });
    if (q) query.set("q", q);
    if (nextFilter === "unread") query.set("filter", "unread");
    return `/admin/support?${query.toString()}`;
  };

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Team support inbox"
      subtitle="Live chats from students and staff, with search, unread filtering and canned replies. Replies notify the person immediately."
      current="/admin/support"
      badge="Admin"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Conversations" value={allThreads.size} />
        <Stat
          label="Waiting for a reply"
          value={waitingThreads}
          tone={waitingThreads > 0 ? "warn" : "good"}
        />
        <Stat
          label="Unread messages"
          value={unreadMessages}
          tone={unreadMessages > 0 ? "info" : "neutral"}
        />
        <Stat label="Showing" value={threads.length} hint="After search/filter" />
      </div>

      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[300px_1fr]">
        <Card title="Conversations">
          <form method="get" action="/admin/support" className="mb-3 space-y-2">
            <label className="sr-only" htmlFor="support-search">
              Search conversations
            </label>
            <input
              id="support-search"
              name="q"
              defaultValue={q}
              placeholder="Search name, email, ID or text…"
              className={compactField}
            />
            <div className="flex items-center gap-2">
              <select
                name="filter"
                defaultValue={filter}
                className={compactField}
                aria-label="Conversation filter"
              >
                <option value="all">All conversations</option>
                <option value="unread">Unread only</option>
              </select>
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#1e40af]"
              >
                Filter
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
              <Link
                href={`/admin/support${q ? `?q=${encodeURIComponent(q)}` : ""}`}
                className={filter === "all" ? "font-semibold text-[#1d4ed8]" : "text-[#64748b] hover:underline"}
              >
                All
              </Link>
              <span className="text-[#d5dae1]">·</span>
              <Link
                href={`/admin/support?filter=unread${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={filter === "unread" ? "font-semibold text-[#1d4ed8]" : "text-[#64748b] hover:underline"}
              >
                Unread ({waitingThreads})
              </Link>
              {q ? (
                <>
                  <span className="text-[#d5dae1]">·</span>
                  <Link href="/admin/support" className="text-[#64748b] hover:underline">
                    Clear search
                  </Link>
                </>
              ) : null}
            </div>
          </form>

          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              Could not load messages: {error.message}
            </p>
          ) : threads.length === 0 ? (
            <EmptyState title="No matching conversations">
              {allThreads.size === 0
                ? "Messages appear here as soon as a signed-in student or teacher writes from Contact Team AcademiA+."
                : "Try a different search term or clear the unread filter."}
            </EmptyState>
          ) : (
            <ul className="space-y-1.5">
              {threads.map((thread) => (
                <li key={thread.user_id}>
                  <Link
                    href={threadHref(thread.user_id)}
                    className={`block rounded-xl border px-3 py-2.5 transition ${
                      selectedId === thread.user_id
                        ? "border-[#1d4ed8] bg-[#eff6ff]"
                        : "border-[#e5e7eb] hover:bg-[#f8fafc]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-medium text-[#0f172a]">
                        {thread.profile?.full_name ??
                          thread.profile?.email ??
                          "Unknown person"}
                      </span>
                      {thread.unread > 0 ? (
                        <span className="rounded-full bg-[#1d4ed8] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          {thread.unread}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-[#64748b]">
                      {thread.last_body}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#64748b]">
                      {thread.profile?.student_no ?? "Staff"} ·{" "}
                      {thread.total} message{thread.total === 1 ? "" : "s"} ·{" "}
                      {formatStamp(thread.last_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div>
          {selected ? (
            <p className="mb-3 text-[12px] text-[#475569]">
              Chat with <b>{selected.profile?.full_name ?? "Unknown person"}</b>
              {selected.profile?.student_no
                ? ` · ${selected.profile.student_no}`
                : ""}
              {selected.profile?.email ? ` · ${selected.profile.email}` : ""}
              {selected.unread > 0 ? (
                <span className="ml-2">
                  <Badge tone="warn">{selected.unread} unread</Badge>
                </span>
              ) : null}
            </p>
          ) : null}
          {selected ? (
            <SupportChat
              ownerId={selectedId}
              initialMessages={snapshot.ok ? snapshot.messages : []}
              initialSelfId={user.id}
              admin
              cannedReplies={cannedReplies}
            />
          ) : (
            <Card title="Conversation">
              <p className="text-[12px] leading-relaxed text-[#475569]">
                Pick a person on the left to read their thread and reply.
                Replies notify them straight away.
              </p>
            </Card>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card title="Canned replies">
          {cannedError ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
              Canned replies are not enabled yet. Run{" "}
              <code>db/admin-operations.sql</code> in Supabase, then reload this
              page. ({cannedError.message})
            </p>
          ) : cannedReplies.length === 0 ? (
            <p className="text-[12px] leading-relaxed text-[#64748b]">
              No canned reply saved yet. Add a reusable answer on the right; it
              appears as a one-click chip above the support chat composer.
            </p>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {cannedReplies.map((reply) => (
                <li
                  key={reply.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-medium text-[#1e293b]">
                      {reply.title}
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-[#475569]">
                      {reply.body}
                    </p>
                  </div>
                  <ActionButton
                    action={deleteCannedReply}
                    label="Delete"
                    tone="danger"
                    hidden={{ id: reply.id }}
                    confirm={`Delete canned reply “${reply.title}”?`}
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Add a canned reply">
          <ActionForm
            action={saveCannedReply}
            label="Save reply"
            pendingLabel="Saving…"
          >
            <label className={label} htmlFor="canned-title">
              Title
            </label>
            <input
              id="canned-title"
              name="title"
              required
              maxLength={80}
              className={field}
              placeholder="e.g. Password reset steps"
            />
            <label className={`${label} mt-3`} htmlFor="canned-body">
              Reply text
            </label>
            <textarea
              id="canned-body"
              name="body"
              required
              maxLength={2000}
              rows={4}
              className={field}
              placeholder="Write the reusable answer…"
            />
          </ActionForm>
        </Card>
      </div>
    </StaffShell>
  );
}
