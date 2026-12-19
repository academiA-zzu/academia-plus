import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatDay, formatStamp } from "@/lib/staff";

type ClassRow = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
  faculty_id: string | null;
};

type StatRow = {
  class_id: string;
  student_id: string;
  sessions_held: number;
  sessions_attended: number;
  percentage: number | null;
  below_threshold: boolean;
};

const statusTone = {
  open: "good",
  closed: "neutral",
  scheduled: "info",
} as const;

export default async function AdminAcademicsPage() {
  const { supabase, profile } = await requireRole("admin");

  const [{ data: classData }, { data: statData }, { data: sessionData }] =
    await Promise.all([
      supabase
        .from("classes")
        .select("id, code, name, is_active, faculty_id")
        .order("code"),
      supabase
        .from("attendance_stats")
        .select(
          "class_id, student_id, sessions_held, sessions_attended, percentage, below_threshold",
        )
        .limit(2000),
      supabase
        .from("sessions")
        .select(
          "id, class_id, topic, session_date, status, starts_at, ends_at, created_at",
        )
        .order("session_date", { ascending: false })
        .limit(80),
    ]);

  const classes = (classData ?? []) as ClassRow[];
  const classById = new Map(classes.map((row) => [row.id, row]));
  const stats = (statData ?? []) as StatRow[];
  const sessions = (sessionData ?? []) as {
    id: string;
    class_id: string;
    topic: string | null;
    session_date: string;
    status: string;
    starts_at: string | null;
    ends_at: string | null;
    created_at: string;
  }[];

  const sessionIds = sessions.map((session) => session.id);
  const { data: attendanceData } = sessionIds.length
    ? await supabase
        .from("attendance")
        .select("session_id, status")
        .in("session_id", sessionIds)
        .limit(5000)
    : { data: [] as { session_id: string; status: string }[] };

  const attendanceBySession = new Map<
    string,
    { marked: number; attended: number }
  >();
  for (const row of (attendanceData ?? []) as {
    session_id: string;
    status: string;
  }[]) {
    const entry = attendanceBySession.get(row.session_id) ?? {
      marked: 0,
      attended: 0,
    };
    entry.marked += 1;
    if (row.status === "present" || row.status === "late") entry.attended += 1;
    attendanceBySession.set(row.session_id, entry);
  }

  const atRisk = stats
    .filter((row) => row.below_threshold)
    .sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0));

  const atRiskIds = Array.from(new Set(atRisk.map((row) => row.student_id)));
  const { data: studentData } = atRiskIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email, student_no")
        .in("id", atRiskIds)
    : {
        data: [] as {
          id: string;
          full_name: string | null;
          email: string;
          student_no: string | null;
        }[],
      };
  const studentById = new Map(
    (
      (studentData ?? []) as {
        id: string;
        full_name: string | null;
        email: string;
        student_no: string | null;
      }[]
    ).map((row) => [row.id, row]),
  );

  const perClass = classes.map((klass) => {
    const rows = stats.filter((row) => row.class_id === klass.id);
    const percentages = rows
      .map((row) => row.percentage)
      .filter((value): value is number => typeof value === "number");
    const avg =
      percentages.length > 0
        ? percentages.reduce((sum, value) => sum + value, 0) /
          percentages.length
        : null;
    const risk = rows.filter((row) => row.below_threshold).length;
    return {
      klass,
      roster: rows.length,
      held: rows.length ? Math.max(...rows.map((row) => row.sessions_held)) : 0,
      avg,
      risk,
    };
  });

  const openSessions = sessions.filter(
    (session) => session.status === "open",
  ).length;
  const classesWithRisk = perClass.filter((row) => row.risk > 0).length;
  const heldSessions = sessions.filter(
    (session) => session.status === "closed",
  ).length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Attendance & sessions"
      subtitle="Campus-wide attendance and at-risk overview plus the session monitor. Read-only: teachers still own attendance and decisions."
      current="/admin/academics"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="At-risk enrolments"
          value={atRisk.length}
          tone={atRisk.length > 0 ? "bad" : "good"}
          hint="Below the 75% threshold"
        />
        <Stat
          label="Classes with risk"
          value={classesWithRisk}
          tone={classesWithRisk > 0 ? "warn" : "good"}
        />
        <Stat
          label="Open sessions"
          value={openSessions}
          tone={openSessions > 0 ? "info" : "neutral"}
        />
        <Stat
          label="Sessions shown"
          value={sessions.length}
          hint={`${heldSessions} closed · newest first`}
        />
      </div>

      <div className="mt-5 space-y-5">
        <Card title="Class health overview" bodyClassName="overflow-x-auto">
          {perClass.length === 0 ? (
            <EmptyState title="No classes yet">
              Create a class and roster first; attendance statistics will appear
              here as sessions are held.
            </EmptyState>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  {[
                    "Class",
                    "Roster",
                    "Sessions held",
                    "Average attendance",
                    "At risk",
                    "Health",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perClass.map((row) => (
                  <tr
                    key={row.klass.id}
                    className="border-b border-[#f1f5f9] align-top last:border-0"
                  >
                    <td className="py-2.5 pr-3">
                      <Link
                        href={`/admin/classes/${row.klass.id}`}
                        className="text-[11.5px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                      >
                        {row.klass.code} · {row.klass.name}
                      </Link>
                      {!row.klass.is_active ? (
                        <span className="ml-1.5 text-[10px] text-[#64748b]">
                          archived
                        </span>
                      ) : null}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                      {row.roster}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                      {row.held}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                      {row.avg === null ? "—" : `${row.avg.toFixed(1)}%`}
                    </td>
                    <td className="tabular py-2.5 pr-3 text-[11px]">
                      <span className={row.risk > 0 ? "font-semibold text-red-700" : "text-[#475569]"}>
                        {row.risk}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {!row.klass.faculty_id ? (
                        <Badge tone="warn">No teacher</Badge>
                      ) : row.risk > 0 ? (
                        <Badge tone="bad">Needs attention</Badge>
                      ) : row.roster === 0 ? (
                        <Badge tone="warn">No roster</Badge>
                      ) : (
                        <Badge tone="good">Healthy</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="At-risk students" bodyClassName="overflow-x-auto">
          {atRisk.length === 0 ? (
            <EmptyState title="No student is below 75%">
              A student appears here only when their closed-session attendance
              is below the fixed threshold.
            </EmptyState>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  {["Student", "Class", "Attended", "Percentage"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {atRisk.slice(0, 100).map((row) => {
                  const student = studentById.get(row.student_id);
                  const klass = classById.get(row.class_id);
                  return (
                    <tr
                      key={`${row.class_id}-${row.student_id}`}
                      className="border-b border-[#f1f5f9] align-top last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/admin/people/${row.student_id}`}
                          className="text-[11.5px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                        >
                          {student?.full_name ?? "Unknown student"}
                        </Link>
                        <p className="text-[10px] text-[#64748b]">
                          {student?.student_no ?? student?.email ?? row.student_id}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-[#475569]">
                        {klass ? `${klass.code} · ${klass.name}` : row.class_id}
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                        {row.sessions_attended}/{row.sessions_held}
                      </td>
                      <td className="py-2.5">
                        <Badge tone="bad">
                          {typeof row.percentage === "number"
                            ? `${row.percentage.toFixed(1)}%`
                            : "—"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Session monitor" bodyClassName="overflow-x-auto">
          {sessions.length === 0 ? (
            <p className="text-[12px] text-[#64748b]">
              No attendance session has been recorded yet.
            </p>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  {[
                    "Date",
                    "Class",
                    "Topic",
                    "State",
                    "Attendance",
                    "Opened / closed",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => {
                  const klass = classById.get(session.class_id);
                  const counts = attendanceBySession.get(session.id) ?? {
                    marked: 0,
                    attended: 0,
                  };
                  return (
                    <tr
                      key={session.id}
                      className="border-b border-[#f1f5f9] align-top last:border-0"
                    >
                      <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                        {formatDay(session.session_date)}
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-[#334155]">
                        {klass ? (
                          <Link
                            href={`/admin/classes/${klass.id}`}
                            className="hover:text-[#1d4ed8] hover:underline"
                          >
                            {klass.code}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-[11.5px] text-[#1e293b]">
                        {session.topic ?? "Attendance session"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          tone={
                            statusTone[
                              session.status as keyof typeof statusTone
                            ] ?? "neutral"
                          }
                        >
                          {session.status}
                        </Badge>
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                        {counts.attended} present/late · {counts.marked} recorded
                      </td>
                      <td className="tabular py-2.5 text-[10.5px] text-[#64748b]">
                        {session.starts_at
                          ? formatStamp(session.starts_at)
                          : formatStamp(session.created_at)}
                        {session.ends_at
                          ? ` → ${formatStamp(session.ends_at)}`
                          : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
