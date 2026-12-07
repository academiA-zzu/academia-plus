import Link from "next/link";
import { InfoCard } from "@/components/InfoCard";
import { requireRole } from "@/lib/auth";
import { StudentShell } from "@/components/StudentShell";
import { Card, EmptyState } from "@/components/ui";
import { MessageThread } from "@/components/MessageThread";
import {
  getStudentContacts,
  getThread,
  messagingReady,
  relativeTime,
} from "@/lib/messaging";

export default async function StudentMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const { with: withParam } = await searchParams;
  const { supabase, profile } = await requireRole("student");

  const tableReady = await messagingReady(supabase);
  const directory = tableReady
    ? await getStudentContacts(supabase, profile.id)
    : null;
  const ready = directory !== null;
  const contacts = directory ?? [];

  const selected =
    contacts.find((contact) => contact.id === withParam) ?? contacts[0] ?? null;
  const messages = selected
    ? await getThread(supabase, profile.id, selected.id)
    : [];

  return (
    <StudentShell
      profile={profile}
      title="Messages"
      subtitle="Write to the teacher who runs each of your classes. A thread is private: only you and that teacher can read it."
      current="/student/messages"
    >
      {!ready ? (
        <Card title="Messaging is not switched on yet">
          <p className="text-[12.5px] leading-relaxed text-[#475569]">
            The messages table or its helper is missing. Run{" "}
            <code className="rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[11.5px]">
              db/messaging.sql
            </code>{" "}
            in the Supabase SQL editor, then reload this page. Nothing else is
            affected.
          </p>
        </Card>
      ) : contacts.length === 0 ? (
        <EmptyState title="No teacher to write to yet">
          A conversation opens as soon as you are on the roster of a class that
          has a teacher. Your class teacher appears here automatically.
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Card title="Your teachers" bodyClassName="space-y-1">
            <ul>
              {contacts.map((contact) => {
                const active = selected?.id === contact.id;
                return (
                  <li key={contact.id}>
                    <Link
                      href={`/student/messages?with=${contact.id}`}
                      aria-current={active ? "true" : undefined}
                      className={`block rounded-lg px-2.5 py-2.5 transition ${
                        active ? "bg-[#eff6ff]" : "hover:bg-[#f5f7fa]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`truncate text-[12.5px] font-medium ${
                              active ? "text-[#1d4ed8]" : "text-[#1e293b]"
                            }`}
                          >
                            {contact.full_name ?? contact.email}
                          </p>
                          <p className="truncate text-[10.5px] text-[#64748b]">
                            {contact.class_code}
                          </p>
                        </div>
                        {contact.unread > 0 ? (
                          <span className="tabular rounded-full bg-[#1d4ed8] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {contact.unread}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-[#64748b]">
                        {contact.last_body ?? "No messages yet"}
                      </p>
                      {contact.last_at ? (
                        <p className="mt-0.5 text-[10px] text-[#64748b]">
                          {relativeTime(contact.last_at)}
                        </p>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card>
            {selected ? (
              <MessageThread
                me={profile.id}
                myName={profile.full_name ?? "You"}
                otherId={selected.id}
                otherName={selected.full_name ?? selected.email}
                otherHandle={selected.number ?? selected.email}
                classId={selected.class_id}
                classCode={selected.class_code}
                messages={messages}
                unread={selected.unread}
              />
            ) : (
              <EmptyState title="Pick a teacher">
                Choose a class teacher on the left to open the conversation.
              </EmptyState>
            )}
          </Card>
        </div>
      )}

      <InfoCard title="How this works" className="mt-5">
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#64748b]">
          <li>
            · A message goes to one teacher, not the whole class. Class-wide
            announcements stay in Notices.
          </li>
          <li>
            · The teacher sees it in their workspace with an unread badge, and
            the thread opens where you left it.
          </li>
          <li>
            · Messages are kept as written. There is no edit and no delete, so
            the record stays honest for both sides.
          </li>
        </ul>
      </InfoCard>
    </StudentShell>
  );
}
