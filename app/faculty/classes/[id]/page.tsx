import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formatPercent } from "@/lib/percent";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat, field, label } from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import {
  ATTENDANCE_THRESHOLD,
  formatDay,
  formatStamp,
  getRoster,
  sessionsToRecover,
} from "@/lib/staff";
import { addStudentToClass, removeStudentFromClass } from "../../actions";

export default async function FacultyClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, profile } = await requireRole("faculty");

  const { data: klass } = await supabase
    .from("classes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!klass) notFound();

  const roster = await getRoster(supabase, id);
  const { data: sessionRows } = await supabase
    .from("sessions")
    .select("id, topic, session_date, status")
    .eq("class_id", id)
    .order("session_date", { ascending: false })
    .limit(12);

  const sessions = (sessionRows ?? []) as {
    id: string;
    topic: string | null;
    session_date: string;
    status: string;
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

  const markedBySession = new Map<string, number>();
  for (const mark of (marks ?? []) as {
    session_id: string;
    status: string;
  }[]) {
    if (mark.status === "present" || mark.status === "late") {
      markedBySession.set(
        mark.session_id,
        (markedBySession.get(mark.session_id) ?? 0) + 1,
      );
    }
  }

  const below = roster.filter((student) => student.below);
  const held = roster.length ? Math.max(...roster.map((s) => s.held)) : 0;
  const scored = roster.filter((student) => student.percentage !== null);
  const classAverage =
    scored.length === 0
      ? null
      : Math.round(
          (scored.reduce((sum, student) => sum + (student.percentage ?? 0), 0) /
            scored.length) *
            10,
        ) / 10;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title={klass.name as string}
      subtitle={`${klass.code} · ${klass.department ?? "Department not set"} · ${
        klass.semester ?? "Semester not set"
      }`}
      current="/faculty/classes"
      badge={(klass.code as string) ?? "Class"}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link
          href="/faculty/classes"
          className="text-[11.5px] font-medium text-[#64748b] hover:text-[#1d4ed8]"
        >
          ← All classes
        </Link>
        <span className="text-[#cbd5e1]">/</span>
        <span className="tabular text-[11.5px] text-[#64748b]">
          {klass.code as string}
        </span>
        {klass.is_active ? (
          <Badge tone="info">Active</Badge>
        ) : (
          <Badge tone="neutral">Archived</Badge>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Students" value={roster.length} hint="On this roster" />
        <Stat label="Sessions held" value={held} hint="Closed sessions" />
        <Stat
          label="Class average"
          value={
            classAverage === null ? "—" : `${formatPercent(classAverage)} %`
          }
          tone={
            classAverage !== null && classAverage < ATTENDANCE_THRESHOLD
              ? "warn"
              : "neutral"
          }
          hint="Across students with a record"
        />
        <Stat
          label={`Below ${ATTENDANCE_THRESHOLD} %`}
          value={below.length}
          tone={below.length > 0 ? "bad" : "good"}
          hint="Needs a conversation"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Roster"
          action={
            <span className="tabular text-[11px] text-[#64748b]">
              {roster.length} students
            </span>
          }
          bodyClassName="overflow-x-auto"
        >
          {roster.length === 0 ? (
            <EmptyState title="Nobody is on this roster yet">
              Add the student's account email on the right. Only an account that
              already exists in AcademiA+ can be added, so a typo cannot invent
              a person.
            </EmptyState>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Student
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Attended
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Rate
                  </th>
                  <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {roster.map((student) => {
                  const rate = student.percentage ?? 0;
                  const recover = sessionsToRecover(
                    student.attended,
                    student.held,
                  );
                  return (
                    <tr
                      key={student.id}
                      className="border-b border-[#f1f5f9] last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <p className="text-[12.5px] font-medium text-[#1e293b]">
                          {student.full_name ?? "Unnamed student"}
                        </p>
                        <p className="tabular text-[10.5px] text-[#64748b]">
                          {student.student_no ?? student.email}
                        </p>
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[11.5px] text-[#475569]">
                        {student.held === 0 ? (
                          <span className="text-[#64748b]">No sessions</span>
                        ) : (
                          <>
                            {student.attended} / {student.held}
                          </>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-14 overflow-hidden rounded-full bg-[#eef2f7]">
                            <span
                              className={`block h-full rounded-full ${
                                student.below ? "bg-red-500" : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.min(100, rate)}%` }}
                            />
                          </span>
                          <span
                            className={`tabular text-[11.5px] font-semibold ${
                              student.below ? "text-red-700" : "text-[#334155]"
                            }`}
                          >
                            {student.percentage === null
                              ? "—"
                              : `${formatPercent(rate)} %`}
                          </span>
                        </div>
                        {student.below && recover > 0 ? (
                          <p className="mt-0.5 text-[10px] text-[#64748b]">
                            {recover} attended in a row to recover
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2.5 text-right">
                        <ActionButton
                          action={removeStudentFromClass}
                          label="Remove"
                          pendingLabel="…"
                          tone="danger"
                          confirm={`Remove ${student.full_name ?? student.email} from this class? Their attendance history stays with them.`}
                          hidden={{
                            class_id: id,
                            student_id: student.id,
                          }}
                          className="inline-block"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Add a student">
            <ActionForm
              action={addStudentToClass}
              label="Add to class"
              pendingLabel="Adding…"
              hidden={{ class_id: id }}
            >
              <label className={label} htmlFor="student-email">
                Account email
              </label>
              <input
                id="student-email"
                name="email"
                type="email"
                required
                placeholder="student@zzu.edu.cn"
                className={field}
              />
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
                The address must belong to an existing student account at this
                university.
              </p>
            </ActionForm>
          </Card>

          <Card
            title="Recent sessions"
            action={
              <Link
                href="/faculty/attendance"
                className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
              >
                Console
              </Link>
            }
          >
            {sessions.length === 0 ? (
              <p className="text-[12.5px] leading-relaxed text-[#64748b]">
                No session has been opened for this class yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {sessions.map((session) => (
                  <li key={session.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-[#1e293b]">
                          {session.topic ?? "Class session"}
                        </p>
                        <p className="tabular text-[10.5px] text-[#64748b]">
                          {formatDay(session.session_date)}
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
                      {markedBySession.get(session.id) ?? 0} marked present ·{" "}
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

          <Card title="Class details">
            <dl className="space-y-2 text-[11.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#64748b]">Code</dt>
                <dd className="tabular font-medium text-[#334155]">
                  {klass.code as string}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#64748b]">Semester</dt>
                <dd className="text-right font-medium text-[#334155]">
                  {(klass.semester as string) ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#64748b]">Created</dt>
                <dd className="text-right font-medium text-[#334155]">
                  {formatStamp((klass.created_at as string) ?? null)}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
