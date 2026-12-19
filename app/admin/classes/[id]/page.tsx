import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import {
  Badge,
  Card,
  DataRow,
  EmptyState,
  Stat,
  field,
  label,
} from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatDay, formatStamp } from "@/lib/staff";
import { addClassMember, removeClassMember } from "../../actions";

type MemberRow = {
  student_id: string;
  joined_at: string;
  profiles: {
    id: string;
    full_name: string | null;
    email: string;
    student_no: string | null;
    department: string | null;
    is_active: boolean;
  } | null;
};

export default async function AdminClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { supabase, profile } = await requireRole("admin");

  const { data: klass } = await supabase
    .from("classes")
    .select(
      "id, code, name, department, semester, faculty_id, is_active, created_at, profiles!classes_faculty_id_fkey(full_name, email)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!klass) notFound();

  const teacher = (klass as unknown as {
    profiles: { full_name: string | null; email: string } | null;
  }).profiles;

  const [
    { data: memberData },
    { data: statData },
    { data: sessionData },
    { data: allStudents },
  ] = await Promise.all([
    supabase
      .from("class_members")
      .select(
        "student_id, joined_at, profiles(id, full_name, email, student_no, department, is_active)",
      )
      .eq("class_id", id),
    supabase
      .from("attendance_stats")
      .select(
        "student_id, sessions_held, sessions_attended, percentage, below_threshold",
      )
      .eq("class_id", id),
    supabase
      .from("sessions")
      .select("id, topic, session_date, status, starts_at, ends_at")
      .eq("class_id", id)
      .order("session_date", { ascending: false })
      .limit(10),
    supabase
      .from("profiles")
      .select("id, full_name, email, student_no")
      .eq("role", "student")
      .eq("is_active", true)
      .order("full_name")
      .limit(500),
  ]);

  const members = ((memberData ?? []) as unknown as MemberRow[]).filter(
    (row) => row.profiles,
  );
  const memberIds = new Set(members.map((row) => row.student_id));
  const stats = new Map(
    (
      (statData ?? []) as {
        student_id: string;
        sessions_held: number;
        sessions_attended: number;
        percentage: number | null;
        below_threshold: boolean;
      }[]
    ).map((row) => [row.student_id, row]),
  );
  const sessions = (sessionData ?? []) as {
    id: string;
    topic: string | null;
    session_date: string;
    status: string;
    starts_at: string | null;
    ends_at: string | null;
  }[];
  const candidates = (
    (allStudents ?? []) as {
      id: string;
      full_name: string | null;
      email: string;
      student_no: string | null;
    }[]
  ).filter((student) => !memberIds.has(student.id));

  const atRisk = members.filter(
    (member) => stats.get(member.student_id)?.below_threshold,
  ).length;
  const openSessions = sessions.filter(
    (session) => session.status === "open",
  ).length;
  const percentages = members
    .map((member) => stats.get(member.student_id)?.percentage)
    .filter((value): value is number => typeof value === "number");
  const average =
    percentages.length > 0
      ? (percentages.reduce((sum, value) => sum + value, 0) / percentages.length).toFixed(1)
      : "—";

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title={`${klass.code} · ${klass.name}`}
      subtitle="Class roster manager and class health. Add or remove students without touching attendance history."
      current="/admin/classes"
      badge="Administrator"
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          href="/admin/classes"
          className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
        >
          ← All classes
        </Link>
        <Link
          href="/admin/academics"
          className="text-[11.5px] font-medium text-[#475569] hover:text-[#1d4ed8] hover:underline"
        >
          Attendance &amp; sessions overview
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Roster" value={members.length} hint="Active students in class" />
        <Stat
          label="At risk"
          value={atRisk}
          tone={atRisk > 0 ? "bad" : "good"}
          hint="Below 75% attendance"
        />
        <Stat label="Average attendance" value={average === "—" ? "—" : `${average}%`} />
        <Stat
          label="Sessions"
          value={sessions.length}
          hint={`${openSessions} open in recent list`}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card title="Roster">
            {members.length === 0 ? (
              <EmptyState title="No students on this roster">
                Add an active student from the panel on the right. Once enrolled,
                their attendance percentage appears here.
              </EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e5e7eb]">
                      {[
                        "Student",
                        "ID",
                        "Attendance",
                        "Joined",
                        "Action",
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
                    {members
                      .slice()
                      .sort((a, b) =>
                        (a.profiles?.full_name ?? "").localeCompare(
                          b.profiles?.full_name ?? "",
                        ),
                      )
                      .map((member) => {
                        const stat = stats.get(member.student_id);
                        const pct = stat?.percentage;
                        return (
                          <tr
                            key={member.student_id}
                            className="border-b border-[#f1f5f9] align-top last:border-0"
                          >
                            <td className="py-2.5 pr-3">
                              <Link
                                href={`/admin/people/${member.student_id}`}
                                className="text-[12px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                              >
                                {member.profiles?.full_name ?? "Unnamed"}
                              </Link>
                              <p className="text-[10.5px] text-[#64748b]">
                                {member.profiles?.email}
                              </p>
                              <p className="text-[10px] text-[#64748b]">
                                {member.profiles?.department ?? "—"}
                              </p>
                            </td>
                            <td className="tabular py-2.5 pr-3 text-[11px] text-[#64748b]">
                              {member.profiles?.student_no ?? "—"}
                            </td>
                            <td className="py-2.5 pr-3">
                              {typeof pct === "number" ? (
                                <Badge tone={stat?.below_threshold ? "bad" : "good"}>
                                  {pct.toFixed(1)}%
                                </Badge>
                              ) : (
                                <Badge tone="neutral">No sessions</Badge>
                              )}
                              <p className="mt-1 text-[10px] text-[#64748b]">
                                {stat
                                  ? `${stat.sessions_attended}/${stat.sessions_held} attended`
                                  : "No held sessions"}
                              </p>
                            </td>
                            <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                              {formatStamp(member.joined_at)}
                            </td>
                            <td className="py-2.5">
                              <ActionButton
                                action={removeClassMember}
                                label="Remove"
                                tone="danger"
                                hidden={{
                                  class_id: id,
                                  student_id: member.student_id,
                                }}
                                confirm={`Remove ${member.profiles?.full_name ?? "this student"} from ${klass.code}? Attendance history is kept.`}
                              />
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Recent sessions">
            {sessions.length === 0 ? (
              <p className="text-[12px] text-[#64748b]">
                No attendance session has been created for this class yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e5e7eb]">
                      {["Date", "Topic", "State", "Window"].map((heading) => (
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
                    {sessions.map((session) => (
                      <tr
                        key={session.id}
                        className="border-b border-[#f1f5f9] align-top last:border-0"
                      >
                        <td className="tabular py-2.5 pr-3 text-[11px] text-[#334155]">
                          {formatDay(session.session_date)}
                        </td>
                        <td className="py-2.5 pr-3 text-[11.5px] text-[#1e293b]">
                          {session.topic ?? "Attendance session"}
                        </td>
                        <td className="py-2.5 pr-3">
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
                        </td>
                        <td className="tabular py-2.5 text-[10.5px] text-[#64748b]">
                          {session.starts_at
                            ? `${formatStamp(session.starts_at)} → ${
                                session.ends_at
                                  ? formatStamp(session.ends_at)
                                  : "—"
                              }`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Class details">
            <DataRow label="Code">{klass.code}</DataRow>
            <DataRow label="Name">{klass.name}</DataRow>
            <DataRow label="Department">{klass.department ?? "—"}</DataRow>
            <DataRow label="Semester">{klass.semester ?? "—"}</DataRow>
            <DataRow label="Teacher">
              {teacher?.full_name ?? teacher?.email ?? "Unassigned"}
            </DataRow>
            <DataRow label="State">
              {klass.is_active ? (
                <Badge tone="good">Active</Badge>
              ) : (
                <Badge tone="neutral">Archived</Badge>
              )}
            </DataRow>
            <DataRow label="Created">{formatStamp(klass.created_at)}</DataRow>
          </Card>

          <Card title="Add a student to the roster">
            {candidates.length === 0 ? (
              <p className="text-[12px] leading-relaxed text-[#64748b]">
                Every active student account is already on this roster.
              </p>
            ) : (
              <ActionForm
                action={addClassMember}
                label="Add to class"
                pendingLabel="Adding…"
                hidden={{ class_id: id }}
              >
                <label className={label} htmlFor="roster-student">
                  Student
                </label>
                <select
                  id="roster-student"
                  name="student_id"
                  required
                  defaultValue=""
                  className={field}
                >
                  <option value="" disabled>
                    Choose an active student…
                  </option>
                  {candidates.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.full_name ?? student.email}
                      {student.student_no ? ` · ${student.student_no}` : ""}
                    </option>
                  ))}
                </select>
              </ActionForm>
            )}
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              Only student accounts can join a roster. Removing a student keeps
              their past attendance rows and audit records intact.
            </p>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
