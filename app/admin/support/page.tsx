import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, EmptyState } from "@/components/ui";
import { SupportChat } from "@/components/SupportChat";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { supportSnapshot } from "@/app/support/actions";
import { formatStamp } from "@/lib/staff";

type SupportPerson = {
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

/** Every support thread, with the selected person's live conversation. */
export default async function AdminSupportPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const { with: withParam } = await searchParams;
  const { supabase, user, profile } = await requireRole("admin");

  const { data: peopleData, error } = await supabase
    .from("support_messages")
    .select(
      "user_id, body, created_at, read_by_admin_at, sender_id, profiles!support_messages_user_id_fkey(full_name, email, student_no)",
    )
    .order("created_at", { ascending: false });

  const people = new Map<string, SupportPerson>();
  for (const row of (peopleData ?? []) as unknown as SupportPerson[]) {
    if (!people.has(row.user_id)) people.set(row.user_id, row);
  }

  const selectedId = withParam ?? people.keys().next().value ?? user.id;
  const snapshot = await supportSnapshot(selectedId);
  const selected = people.get(selectedId);

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Team support inbox"
      subtitle="Live chats from students and staff. Replies notify the person immediately."
      current="/admin/support"
      badge="Admin"
    >
      <div className="grid items-start gap-4 lg:grid-cols-[280px_1fr]">
        <Card title="Conversations">
          {error || people.size === 0 ? (
            <EmptyState title="No conversations yet">
              Messages appear here as soon as a signed-in student or teacher
              writes from Contact Team AcademiA+. If nobody can write yet, the
              support inbox has not been enabled for this university.
            </EmptyState>
          ) : (
            <ul className="space-y-1.5">
              {[...people.values()].map((person) => (
                <li key={person.user_id}>
                  <Link
                    href={`/admin/support?with=${person.user_id}`}
                    className={`block rounded-xl border px-3 py-2.5 transition ${
                      selectedId === person.user_id
                        ? "border-[#1d4ed8] bg-[#eff6ff]"
                        : "border-[#e5e7eb] hover:bg-[#f8fafc]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12px] font-medium text-[#0f172a]">
                        {person.profiles?.full_name ?? person.profiles?.email}
                      </span>
                      {!person.read_by_admin_at &&
                      person.sender_id !== user.id ? (
                        <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-[#64748b]">
                      {person.body}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#64748b]">
                      {person.profiles?.student_no} ·{" "}
                      {formatStamp(person.created_at)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div>
          {people.size === 0 ? (
            <Card title="Conversation">
              <p className="text-[12px] leading-relaxed text-[#475569]">
                Pick a person on the left to read their thread and reply.
                Replies notify them straight away.
              </p>
            </Card>
          ) : null}
          {selected ? (
            <p className="mb-3 text-[12px] text-[#475569]">
              Chat with <b>{selected.profiles?.full_name}</b> ·{" "}
              {selected.profiles?.student_no}
            </p>
          ) : null}
          {selected ? (
            <SupportChat
              ownerId={selectedId}
              initialMessages={snapshot.ok ? snapshot.messages : []}
              initialSelfId={user.id}
              admin
            />
          ) : null}
        </div>
      </div>
    </StaffShell>
  );
}
