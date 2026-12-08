import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Card, EmptyState, Stat } from "@/components/ui";
import { MessageThread } from "@/components/MessageThread";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { getFacultyClasses } from "@/lib/staff";
import {
  getFacultyContacts,
  getThread,
  messagingReady,
  relativeTime,
} from "@/lib/messaging";

export default async function FacultyMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string }>;
}) {
  const { with: withParam } = await searchParams;
  const { supabase, profile } = await requireRole("faculty");

  const classes = await getFacultyClasses(supabase, profile.id);
  const classIds = classes.map((klass) => klass.id);

  const ready = await messagingReady(supabase);
  const contacts = ready
    ? await getFacultyContacts(supabase, profile.id, classIds)
    : [];

  const selected =
    contacts.find((contact) => contact.id === withParam) ??
    contacts.find((contact) => contact.unread > 0) ??
    contacts[0] ??
    null;
  const messages = selected
    ? await getThread(supabase, selected.id, profile.id)
    : [];

  const unread = contacts.reduce((sum, contact) => sum + contact.unread, 0);
  const written = contacts.filter((contact) => contact.last_at).length;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Messages"
      subtitle="One thread per student. A student writes from their own area; the answer lands here and in their thread."
      current="/faculty/messages"
      badge="Faculty"
    >
      {ready ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat
            label="Unread"
            value={unread}
            tone={unread > 0 ? "info" : "neutral"}
            hint={unread > 0 ? "Waiting for an answer" : "Nothing waiting"}
          />
          <Stat label="Threads" value={written} hint="Students who wrote" />
          <Stat
            label="Students"
            value={contacts.length}
            hint="On your rosters"
          />
        </div>
      ) : null}

      {!ready ? (
        <Card title="Messaging is not switched on yet" className="mt-5">
          <p className="text-[12.5px] leading-relaxed text-[#475569]">
            The messages table is missing. Run{" "}
            <code className="rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[11.5px]">
              db/messaging.sql
            </code>{" "}
            in the Supabase SQL editor, then reload this page. Progress and
            every other screen keep working meanwhile.
          </p>
        </Card>
      ) : contacts.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="No students yet">
            A conversation opens once a class of yours has students on its
            roster.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Card title="Students" bodyClassName="space-y-1">
            <ul>
              {contacts.map((contact) => {
                const active = selected?.id === contact.id;
                return (
                  <li key={contact.id}>
                    <Link
                      href={`/faculty/messages?with=${contact.id}`}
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
                          <p className="tabular truncate text-[10.5px] text-[#64748b]">
                            {contact.number ?? contact.email} ·{" "}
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
              <EmptyState title="Pick a student">
                Choose a student on the left to open the conversation.
              </EmptyState>
            )}
          </Card>
        </div>
      )}

      <Card title="What this is for" className="mt-5">
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#64748b]">
          <li>
            · A private thread with one student. Announcements to the whole
            class belong in Notices.
          </li>
          <li>
            · You can open a thread with any student on your roster, not only
            one who wrote first.
          </li>
          <li>
            · Messages are stored as written. Neither side can edit or delete
            one after it is sent.
          </li>
        </ul>
      </Card>
    </StaffShell>
  );
}
