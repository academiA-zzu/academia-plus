import Link from "next/link";
import { InfoCard } from "@/components/InfoCard";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, Stat, EmptyState } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import {
  checkinClosesAt,
  formatDay,
  getFacultyClasses,
} from "@/lib/staff";
import { SessionConsole, type OpenSessionInfo } from "./SessionConsole";

/**
 * Attendance console.
 *
 * The live panel is a client component because the rotating code is generated
 * by a server action and kept only in memory there. Everything below it — the
 * session history — is read on the server from the teacher's own rows.
 */
export default async function FacultyAttendancePage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const classIds = classes.map((klass) => klass.id);

  const extendedOpen = classIds.length
    ? await supabase
        .from("sessions")
        .select(
          "id, class_id, topic, code_window_secs, starts_at, created_at, checkin_closes_at",
        )
        .in("class_id", classIds)
        .eq("status", "open")
    : { data: [] as Record<string, unknown>[], error: null };

  const openRows = extendedOpen.error
    ? (
        await supabase
          .from("sessions")
          .select("id, class_id, topic, code_window_secs, starts_at, created_at")
          .in("class_id", classIds)
          .eq("status", "open")
      ).data
    : extendedOpen.data;

  const { data: sessionRows } = classIds.length
    ? await supabase
        .from("sessions")
        .select("id, class_id, topic, session_date, status, created_at")
        .in("class_id", classIds)
        .order("session_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(20)
    : { data: [] as Record<string, unknown>[] };

  const sessions = (sessionRows ?? []) as {
    id: string;
    class_id: string;
    topic: string | null;
    session_date: string;
    status: string;
    created_at: string;
  }[];

  const { data: marks } = sessions.length
    ? await supabase
        .from("attendance")
        .select("session_id, status")
        .in(
          "session_id",
          sessions.map((session) => session.id),
        )
    : { data: [] as { session_id: string; status: string }[] };

  const presentBySession = new Map<string, number>();
  for (const mark of (marks ?? []) as {
    session_id: string;
    status: string;
  }[]) {
    if (mark.status === "present" || mark.status === "late") {
      presentBySession.set(
        mark.session_id,
        (presentBySession.get(mark.session_id) ?? 0) + 1,
      );
    }
  }

  const openSessions: OpenSessionInfo[] = (
    (openRows ?? []) as {
      id: string;
      class_id: string;
      topic: string | null;
      code_window_secs: number | null;
      starts_at?: string | null;
      created_at?: string | null;
      checkin_closes_at?: string | null;
    }[]
  ).map((row) => ({
    id: row.id,
    classId: row.class_id,
    classCode:
      classes.find((klass) => klass.id === row.class_id)?.code ?? "Class",
    topic: row.topic,
    windowSecs: row.code_window_secs ?? 30,
    checkinClosesAt:
      row.checkin_closes_at ??
      checkinClosesAt(row.starts_at ?? row.created_at ?? new Date()),
  }));

  const closed = sessions.filter((session) => session.status === "closed");
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Attendance"
      subtitle="Open a session, read out the six-digit code, and mark anyone the code missed."
      current="/faculty/attendance"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Open now"
          value={openSessions.length}
          tone={openSessions.length > 0 ? "good" : "neutral"}
        />
        <Stat
          label="Sessions today"
          value={sessions.filter((s) => s.session_date === today).length}
        />
        <Stat
          label="Closed sessions"
          value={closed.length}
          hint="In the last 20"
        />
        <Stat
          label="Classes"
          value={classes.length}
          hint={classes.length === 0 ? "None assigned" : "Assigned to you"}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <SessionConsole
            classes={classes.map((klass) => ({
              id: klass.id,
              code: klass.code,
              name: klass.name,
              students: klass.students,
            }))}
            openSessions={openSessions}
          />
        </div>

        <div className="space-y-5">
          <InfoCard title="How marking works">
            <ol className="space-y-3 text-[11.5px] leading-relaxed text-[#475569]">
              <li>
                <span className="font-semibold text-[#1e293b]">
                  1. One code, 30 seconds.
                </span>{" "}
                The six digits change automatically. An old screenshot stops
                working, and the whole check-in window closes after two minutes.
              </li>
              <li>
                <span className="font-semibold text-[#1e293b]">
                  2. One reading.
                </span>{" "}
                A student shares their location once, when they submit. No
                movement history is stored.
              </li>
              <li>
                <span className="font-semibold text-[#1e293b]">
                  3. Outside is not absent.
                </span>{" "}
                A reading beyond 150 m is recorded as outside and shown to you
                for a decision.
              </li>
              <li>
                <span className="font-semibold text-[#1e293b]">
                  4. Closing writes the rest.
                </span>{" "}
                Students who marked nothing are written absent, so the
                percentage stays honest.
              </li>
            </ol>
          </InfoCard>

          <Card title="Recent sessions">
            {sessions.length === 0 ? (
              <p className="text-[12px] leading-relaxed text-[#64748b]">
                No session has been opened yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {sessions.slice(0, 8).map((session) => (
                  <li key={session.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-[#1e293b]">
                          {session.topic ?? "Class session"}
                        </p>
                        <p className="tabular text-[10.5px] text-[#64748b]">
                          {classes.find((k) => k.id === session.class_id)
                            ?.code ?? "Class"}{" "}
                          · {formatDay(session.session_date)}
                        </p>
                      </div>
                      <Badge
                        tone={
                          session.status === "open"
                            ? "good"
                            : session.status === "closed"
                              ? "neutral"
                              : "info"
                        }
                      >
                        {session.status}
                      </Badge>
                    </div>
                    <p className="tabular mt-1 text-[10.5px] text-[#64748b]">
                      {presentBySession.get(session.id) ?? 0} present ·{" "}
                      <Link
                        href={`/faculty/attendance/${session.id}`}
                        className="font-medium text-[#1d4ed8] hover:underline"
                      >
                        Review
                      </Link>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {classes.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="Nothing to mark yet">
            Attendance needs a class and a roster. An administrator assigns
            both.
          </EmptyState>
        </div>
      ) : null}
    </StaffShell>
  );
}
