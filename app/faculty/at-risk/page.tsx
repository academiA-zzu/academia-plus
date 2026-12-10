import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPercent } from "@/lib/percent";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import {
  ATTENDANCE_THRESHOLD,
  getFacultyClasses,
  getRoster,
  sessionsToRecover,
} from "@/lib/staff";

/**
 * The at-risk list.
 *
 * "At risk" means exactly one thing here: attendance over closed sessions is
 * below the published 75 % line. It is a prompt for a conversation, not a
 * penalty — the page says how many sessions in a row would bring the student
 * back, which is the number a teacher can actually use.
 */
export default async function FacultyAtRiskPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const rosters = await Promise.all(
    classes.map((klass) => getRoster(supabase, klass.id)),
  );

  const rows = classes.flatMap((klass, index) =>
    rosters[index]
      .filter((student) => student.below)
      .map((student) => ({
        ...student,
        klass,
        recover: sessionsToRecover(student.attended, student.held),
      })),
  );
  rows.sort((a, b) => (a.percentage ?? 0) - (b.percentage ?? 0));

  const totalStudents = rosters.reduce((sum, roster) => sum + roster.length, 0);
  const withRecord = rosters
    .flat()
    .filter((student) => student.percentage !== null).length;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="At risk"
      subtitle={`Students below ${ATTENDANCE_THRESHOLD} % attendance, worst first, with the number of sessions that would recover them.`}
      current="/faculty/at-risk"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label={`Below ${ATTENDANCE_THRESHOLD} %`}
          value={rows.length}
          tone={rows.length > 0 ? "bad" : "good"}
        />
        <Stat label="Students on your rosters" value={totalStudents} />
        <Stat
          label="With an attendance record"
          value={withRecord}
          hint="At least one closed session"
        />
      </div>

      <div className="mt-5 space-y-5">
        {classes.map((klass, index) => {
          const classRows = rows.filter((row) => row.klass.id === klass.id);
          return (
            <Card
              key={klass.id}
              title={`${klass.code} — ${klass.name}`}
              action={
                <span className="flex items-center gap-2">
                  <Badge tone={classRows.length > 0 ? "bad" : "good"}>
                    {classRows.length} below
                  </Badge>
                  <Link
                    href={`/faculty/classes/${klass.id}`}
                    className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
                  >
                    Roster
                  </Link>
                </span>
              }
              bodyClassName="overflow-x-auto"
            >
              {classRows.length === 0 ? (
                <p className="text-[12px] leading-relaxed text-[#64748b]">
                  {rosters[index].length === 0
                    ? "Nobody is on this roster yet."
                    : rosters[index].every((student) => student.held === 0)
                      ? "No closed session yet, so there is no rate to judge. Students appear here after the first session is closed."
                      : `Everyone on this roster is at or above ${ATTENDANCE_THRESHOLD} %.`}
                </p>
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
                      <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                        To recover
                      </th>
                      <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                        Contact
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {classRows.map((student) => (
                      <tr
                        key={student.id}
                        className="border-b border-[#f1f5f9] last:border-0"
                      >
                        <td className="py-2.5 pr-3">
                          <p className="text-[12.5px] font-medium text-[#1e293b]">
                            {student.full_name ?? student.email}
                          </p>
                          <p className="tabular text-[10.5px] text-[#64748b]">
                            {student.student_no ?? student.email}
                          </p>
                        </td>
                        <td className="tabular py-2.5 pr-3 text-[11.5px] text-[#475569]">
                          {student.attended} / {student.held}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="tabular text-[12px] font-semibold text-red-700">
                            {formatPercent(student.percentage)} %
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-2 py-0.5 text-[10.5px] font-medium text-[#475569]">
                            {student.recover} in a row
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <a
                            href={`mailto:${student.email}?subject=${encodeURIComponent(
                              `Attendance in ${klass.code}`,
                            )}`}
                            className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
                          >
                            Email
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          );
        })}

        {classes.length === 0 ? (
          <EmptyState title="No class to review">
            At-risk students are counted per class. Once a class is assigned to
            you and its first session is closed, the list fills itself.
          </EmptyState>
        ) : null}
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-[#64748b]">
        Recovery arithmetic: with a attended out of h held, the smallest n such
        that (a + n) ÷ (h + n) reaches {ATTENDANCE_THRESHOLD} %. Present and
        late both count as attended; a session is held once it is closed.
      </p>
    </StaffShell>
  );
}
