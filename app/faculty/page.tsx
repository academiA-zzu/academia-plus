import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat, EmptyState } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import {
  ATTENDANCE_THRESHOLD,
  formatDay,
  formatStamp,
  getFacultyClasses,
  getLeaveQueue,
  getRoster,
} from "@/lib/staff";
import {
  getFacultyContacts,
  messagingReady,
  relativeTime,
} from "@/lib/messaging";

/**
 * The faculty landing screen.
 *
 * It answers three questions before anything else: what am I teaching, who is
 * waiting on me, and whose attendance is slipping. Every number is counted from
 * the rows the teacher is allowed to read — nothing is estimated.
 */
export default async function FacultyPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const classIds = classes.map((klass) => klass.id);

  const [leave, noticesResult, sessionsResult, rosters] = await Promise.all([
    getLeaveQueue(supabase, user.id, classIds),
    classIds.length
      ? supabase
          .from("notices")
          .select("id, title, class_id, published_at, is_pinned")
          .in("class_id", classIds)
          .order("published_at", { ascending: false })
          .limit(5)
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    classIds.length
      ? supabase
          .from("sessions")
          .select("id, class_id, topic, session_date, status")
          .in("class_id", classIds)
          .eq("status", "open")
      : Promise.resolve({ data: [] as Record<string, unknown>[] }),
    Promise.all(classes.map((klass) => getRoster(supabase, klass.id))),
  ]);

  const students = classes.reduce((sum, klass) => sum + klass.students, 0);
  const sessionsHeld = classes.reduce((sum, klass) => sum + klass.sessions, 0);
  const pendingLeave = leave.filter((row) => row.status === "pending");
  const openSessions = (sessionsResult.data ?? []) as {
    id: string;
    class_id: string;
    topic: string | null;
    session_date: string;
    status: string;
  }[];
  const notices = (noticesResult.data ?? []) as {
    id: string;
    title: string;
    class_id: string;
    published_at: string;
    is_pinned: boolean;
  }[];

  const atRisk = rosters
    .flatMap((roster, index) =>
      roster
        .filter((student) => student.below)
        .map((student) => ({ ...student, classId: classes[index].id })),
    )
    .sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0))
    .slice(0, 6);

  const classCode = (id: string) =>
    classes.find((row) => row.id === id)?.code ?? "Class";

  const messaging = await messagingReady(supabase);
  const contacts = messaging
    ? await getFacultyContacts(supabase, user.id, classIds)
    : [];
  const unreadMessages = contacts.reduce(
    (sum, contact) => sum + contact.unread,
    0,
  );
  const conversations = contacts
    .filter((contact) => contact.last_at)
    .sort((a, b) => (b.last_at ?? "").localeCompare(a.last_at ?? ""))
    .slice(0, 4);

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Today"
      subtitle="Your classes, the students who need a word, and anything waiting for a decision."
      current="/faculty"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Classes" value={classes.length} hint="Assigned to you" />
        <Stat label="Students" value={students} hint="On your rosters" />
        <Stat
          label="Sessions held"
          value={sessionsHeld}
          hint="Closed sessions"
        />
        <Stat
          label="Leave requests"
          value={pendingLeave.length}
          tone={pendingLeave.length > 0 ? "warn" : "neutral"}
          hint={pendingLeave.length > 0 ? "Waiting for you" : "Nothing pending"}
        />
        <Stat
          label={`Below ${ATTENDANCE_THRESHOLD} %`}
          value={atRisk.length}
          tone={atRisk.length > 0 ? "bad" : "good"}
          hint="Needs a conversation"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card
            title="My classes"
            action={
              <Link
                href="/faculty/classes"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                All classes
              </Link>
            }
          >
            {classes.length === 0 ? (
              <EmptyState title="No class is assigned to you yet">
                An administrator assigns a class to a teacher. When that happens
                it appears here with its roster and sessions.
              </EmptyState>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {classes.map((klass) => (
                  <li key={klass.id}>
                    <Link
                      href={`/faculty/classes/${klass.id}`}
                      className="flex items-center justify-between gap-4 py-3 transition hover:bg-[#f8fafc]"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="tabular text-[12px] font-semibold text-[#1d4ed8]">
                            {klass.code}
                          </span>
                          {klass.open_session ? (
                            <Badge tone="good">Session open</Badge>
                          ) : null}
                          {!klass.is_active ? (
                            <Badge tone="neutral">Archived</Badge>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-[#334155]">
                          {klass.name}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-right text-[11.5px] text-[#8a94a3]">
                        {klass.students} students
                        <span className="block">{klass.sessions} sessions</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Students below 75 %"
            action={
              <span className="flex items-center gap-3">
                <Link
                  href="/faculty/progress"
                  className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
                >
                  Progress
                </Link>
                <Link
                  href="/faculty/at-risk"
                  className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
                >
                  Full list
                </Link>
              </span>
            }
          >
            {atRisk.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                Nobody is below the {ATTENDANCE_THRESHOLD} % line in the classes
                you teach. This list counts closed sessions only, so a class
                that has not started yet is not shown as a problem.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {atRisk.map((student) => (
                  <li
                    key={`${student.classId}-${student.id}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[12.5px] font-medium text-[#1e293b]">
                        {student.full_name ?? student.email}
                      </span>
                      <span className="tabular block text-[11px] text-[#8a94a3]">
                        {student.student_no ?? student.email}
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-[12px] font-semibold text-red-700">
                      {student.percentage ?? 0} %
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card
            title="Messages"
            action={
              <Link
                href="/faculty/messages"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                {unreadMessages > 0 ? `${unreadMessages} unread` : "Inbox"}
              </Link>
            }
          >
            {conversations.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                No student has written yet. When one does, the thread appears
                here with a count of what you have not opened.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {conversations.map((contact) => (
                  <li key={contact.id}>
                    <Link
                      href={`/faculty/messages?with=${contact.id}`}
                      className="flex items-start justify-between gap-3 py-2.5 transition hover:bg-[#f8fafc]"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-medium text-[#1e293b]">
                          {contact.full_name ?? contact.email}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-[#64748b]">
                          {contact.last_body}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        {contact.unread > 0 ? (
                          <span className="tabular rounded-full bg-[#1d4ed8] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {contact.unread}
                          </span>
                        ) : null}
                        <span className="mt-1 block text-[10px] text-[#94a3b8]">
                          {relativeTime(contact.last_at)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Open sessions"
            action={
              <Link
                href="/faculty/attendance"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                Open console
              </Link>
            }
          >
            {openSessions.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                No session is open. Start one from the attendance console and
                the six-digit code appears on your screen.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {openSessions.map((session) => (
                  <li
                    key={session.id}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5"
                  >
                    <p className="flex items-center gap-2 text-[12px] font-semibold text-emerald-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      {classCode(session.class_id)}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-emerald-900/80">
                      {session.topic ?? "Class session"} ·{" "}
                      {session.session_date}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Leave waiting"
            action={
              <Link
                href="/faculty/leave"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                Review
              </Link>
            }
          >
            {pendingLeave.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                Nothing is waiting. Requests appear here the moment a student
                submits one for a class you teach.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {pendingLeave.slice(0, 4).map((request) => (
                  <li key={request.id} className="py-2.5">
                    <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                      {request.student?.full_name ?? "Student"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748b]">
                      {formatDay(request.from_date)} →{" "}
                      {formatDay(request.to_date)}
                    </p>
                    <p className="mt-0.5 text-[11px] capitalize text-[#8a94a3]">
                      {request.type} leave
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Recent notices"
            action={
              <Link
                href="/faculty/notices"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                Write one
              </Link>
            }
          >
            {notices.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                You have not published a notice yet. A notice reaches every
                student on the class roster.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {notices.map((notice) => (
                  <li key={notice.id} className="py-2.5">
                    <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                      {notice.title}
                    </p>
                    <p className="tabular mt-0.5 text-[11px] text-[#8a94a3]">
                      {classCode(notice.class_id)} ·{" "}
                      {formatStamp(notice.published_at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-[#94a3b8]">
        Attendance is attended ÷ held, counted over closed sessions. A student
        below {ATTENDANCE_THRESHOLD} % is flagged for a conversation, not
        punished automatically.
        {classes.some((klass) => klass.students > 0)
          ? ` Largest class: ${Math.max(...classes.map((klass) => klass.students))} students.`
          : ""}
      </p>
    </StaffShell>
  );
}
