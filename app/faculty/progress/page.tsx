import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { formatPercent } from "@/lib/percent";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { verifyStudentDocument } from "./actions";
import {
  ATTENDANCE_THRESHOLD,
  formatDay,
  getFacultyClasses,
  getRoster,
  sessionsToRecover,
} from "@/lib/staff";

type Mark = { date: string; status: string };

type ProgressRow = {
  id: string;
  name: string;
  email: string;
  number: string | null;
  classId: string;
  classCode: string;
  held: number;
  attended: number;
  excused: number;
  document: {
    document_id: string;
    kind: string;
    expires_on: string;
    days_left: number;
  } | null;
  percentage: number | null;
  recent: Mark[];
  leaveDays: number;
  quizzes: number;
  quizAverage: number | null;
};

function daysBetween(from: string, to: string) {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.round((end - start) / 86400000) + 1;
}

function band(row: ProgressRow) {
  if (row.percentage === null)
    return { label: "No record", tone: "neutral" as const };
  const absences = row.recent.filter((mark) => mark.status === "absent").length;
  if (row.percentage < ATTENDANCE_THRESHOLD) {
    return { label: "At risk", tone: "bad" as const };
  }
  if (row.percentage < 85 || absences >= 2) {
    return { label: "Watch", tone: "warn" as const };
  }
  return { label: "On track", tone: "good" as const };
}

export default async function FacultyProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; q?: string }>;
}) {
  const { class: classFilter, q } = await searchParams;
  const { supabase, profile } = await requireRole("faculty");

  const classes = await getFacultyClasses(supabase, profile.id);
  const classIds = classes.map((klass) => klass.id);

  if (classIds.length === 0) {
    return (
      <StaffShell
        profile={profile}
        area="Faculty workspace"
        links={facultyLinks}
        groups={facultyGroups}
        title="Study progress"
        subtitle="Every student on your rosters, in one place."
        current="/faculty/progress"
        badge="Faculty"
      >
        <EmptyState title="No class yet">
          A class has to be assigned to you before there is progress to watch.
          An administrator assigns classes from the administration workspace.
        </EmptyState>
      </StaffShell>
    );
  }

  const rosters = await Promise.all(
    classes.map((klass) => getRoster(supabase, klass.id)),
  );

  const { data: sessionRows } = await supabase
    .from("sessions")
    .select("id, class_id, topic, session_date, status")
    .in("class_id", classIds)
    .eq("status", "closed")
    .order("session_date", { ascending: false })
    .limit(120);

  const sessions = (sessionRows ?? []) as {
    id: string;
    class_id: string;
    session_date: string;
    status: string;
  }[];
  const sessionDate = new Map(
    sessions.map((row) => [row.id, row.session_date]),
  );

  const { data: markRows } = sessions.length
    ? await supabase
        .from("attendance")
        .select("session_id, student_id, status")
        .in(
          "session_id",
          sessions.map((row) => row.id),
        )
    : {
        data: [] as {
          session_id: string;
          student_id: string;
          status: string;
        }[],
      };

  const recentByStudent = new Map<string, Mark[]>();
  for (const mark of (markRows ?? []) as {
    session_id: string;
    student_id: string;
    status: string;
  }[]) {
    const date = sessionDate.get(mark.session_id) ?? "";
    const list = recentByStudent.get(mark.student_id) ?? [];
    list.push({ date, status: mark.status });
    recentByStudent.set(mark.student_id, list);
  }
  for (const [studentId, list] of recentByStudent) {
    list.sort((a, b) => b.date.localeCompare(a.date));
    recentByStudent.set(studentId, list.slice(0, 5));
  }

  const { data: leaveRows } = await supabase
    .from("leave_requests")
    .select("student_id, class_id, from_date, to_date, status")
    .in("class_id", classIds)
    .eq("status", "approved");

  const leaveByStudent = new Map<string, number>();
  for (const row of (leaveRows ?? []) as {
    student_id: string;
    from_date: string;
    to_date: string;
  }[]) {
    leaveByStudent.set(
      row.student_id,
      (leaveByStudent.get(row.student_id) ?? 0) +
        daysBetween(row.from_date, row.to_date),
    );
  }

  // Approved leave excuses a closed session instead of counting it as missed.
  const excusedByStudent = new Map<string, number>();
  for (const leave of (leaveRows ?? []) as {
    student_id: string;
    class_id: string;
    from_date: string;
    to_date: string;
  }[]) {
    for (const session of sessions) {
      if (
        session.class_id === leave.class_id &&
        leave.from_date <= session.session_date &&
        leave.to_date >= session.session_date
      ) {
        excusedByStudent.set(
          leave.student_id,
          (excusedByStudent.get(leave.student_id) ?? 0) + 1,
        );
      }
    }
  }

  /* Quizzes are optional: a class may have none, and the table may be empty. */
  const { data: quizRows } = await supabase
    .from("quizzes")
    .select("id, class_id, total_marks")
    .in("class_id", classIds);

  const quizzes = (quizRows ?? []) as {
    id: string;
    class_id: string;
    total_marks: number | string | null;
  }[];
  const quizIds = quizzes.map((quiz) => quiz.id);
  const totalByQuiz = new Map(
    quizzes.map((quiz) => [quiz.id, Number(quiz.total_marks ?? 0) || 0]),
  );

  const { data: attemptRows } = quizIds.length
    ? await supabase
        .from("quiz_attempts")
        .select("student_id, quiz_id, score")
        .in("quiz_id", quizIds)
    : {
        data: [] as {
          student_id: string;
          quiz_id: string;
          score: number | null;
        }[],
      };

  const quizByStudent = new Map<
    string,
    { taken: number; total: number; marks: number }
  >();
  for (const attempt of (attemptRows ?? []) as {
    student_id: string;
    quiz_id: string;
    score: number | string | null;
  }[]) {
    const total = totalByQuiz.get(attempt.quiz_id) ?? 0;
    const score = Number(attempt.score ?? 0);
    if (total <= 0) continue;
    const entry = quizByStudent.get(attempt.student_id) ?? {
      taken: 0,
      total: 0,
      marks: 0,
    };
    entry.taken += 1;
    entry.total += total;
    entry.marks += score;
    quizByStudent.set(attempt.student_id, entry);
  }

  // Document expiry is read through a scoped helper, not the documents table:
  // a teacher sees a kind and a date, never a scan or a passport number.
  const { data: documentRows, error: documentError } = await supabase.rpc(
    "faculty_document_status",
  );
  const documentsReady = !documentError;
  if (documentError) {
    // Users never see this: the column simply shows "—". Keep the detail in
    // the server log for whoever installs db/document-sharing.sql.
    console.warn(
      "faculty_document_status is unavailable, so the Documents column is blank. Run db/document-sharing.sql in the Supabase SQL editor to enable it.",
      documentError.message,
    );
  }
  const documentByStudent = new Map<
    string,
    {
      document_id: string;
      kind: string;
      expires_on: string;
      days_left: number;
    }
  >();
  for (const row of (documentRows ?? []) as {
    document_id: string;
    student_id: string;
    kind: string;
    expires_on: string;
    days_left: number;
  }[]) {
    documentByStudent.set(row.student_id, row);
  }

  const rows: ProgressRow[] = classes.flatMap((klass, index) =>
    rosters[index].map((student) => {
      const quiz = quizByStudent.get(student.id);
      const excused = excusedByStudent.get(student.id) ?? 0;
      const countedHeld = Math.max(0, student.held - excused);
      const percentage =
        countedHeld > 0
          ? Math.round((10000 * student.attended) / countedHeld) / 100
          : null;
      return {
        id: student.id,
        name: student.full_name ?? student.email,
        email: student.email,
        number: student.student_no,
        classId: klass.id,
        classCode: klass.code,
        held: countedHeld,
        attended: student.attended,
        excused,
        percentage,
        document: documentByStudent.get(student.id) ?? null,
        recent: recentByStudent.get(student.id) ?? [],
        leaveDays: leaveByStudent.get(student.id) ?? 0,
        quizzes: quiz?.taken ?? 0,
        quizAverage:
          quiz && quiz.total > 0
            ? Math.round((1000 * quiz.marks) / quiz.total) / 10
            : null,
      };
    }),
  );

  const visible = rows
    .filter((row) => (classFilter ? row.classId === classFilter : true))
    .filter((row) => {
      const needle = (q ?? "").trim().toLowerCase();
      if (!needle) return true;
      return [row.name, row.email, row.number ?? ""].some((value) =>
        value.toLowerCase().includes(needle),
      );
    })
    .sort((a, b) => {
      const rank = { bad: 0, warn: 1, neutral: 2, good: 3 } as const;
      const diff = rank[band(a).tone] - rank[band(b).tone];
      if (diff !== 0) return diff;
      return (a.percentage ?? 101) - (b.percentage ?? 101);
    });

  const scored = visible.filter((row) => row.percentage !== null);
  const average =
    scored.length === 0
      ? null
      : Math.round(
          (scored.reduce((sum, row) => sum + (row.percentage ?? 0), 0) /
            scored.length) *
            10,
        ) / 10;

  const atRisk = visible.filter((row) => band(row).tone === "bad").length;
  const watch = visible.filter((row) => band(row).tone === "warn").length;
  const onTrack = visible.filter((row) => band(row).tone === "good").length;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Study progress"
      subtitle="Attendance, leave and quizzes for every student you teach, counted from the records — never estimated."
      current="/faculty/progress"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Students" value={visible.length} hint="On your rosters" />
        <Stat
          label="On track"
          value={onTrack}
          tone="good"
          hint="75 % and above"
        />
        <Stat
          label="Watch"
          value={watch}
          tone={watch > 0 ? "warn" : "neutral"}
          hint="Below 85 %, or two recent absences"
        />
        <Stat
          label="At risk"
          value={atRisk}
          tone={atRisk > 0 ? "bad" : "neutral"}
          hint="Below 75 %"
        />
      </div>

      <Card
        title={`${visible.length} student${visible.length === 1 ? "" : "s"}`}
        className="mt-5"
        bodyClassName="overflow-x-auto"
        action={
          <span className="text-[11px] text-[#64748b]">
            Class average{" "}
            {average === null ? "—" : `${formatPercent(average)} %`}
          </span>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <Link
            href="/faculty/progress"
            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
              !classFilter
                ? "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]"
                : "border-[#e5e7eb] text-[#475569] hover:bg-[#f5f7fa]"
            }`}
          >
            All classes
          </Link>
          {classes.map((klass) => (
            <Link
              key={klass.id}
              href={`/faculty/progress?class=${klass.id}`}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                classFilter === klass.id
                  ? "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]"
                  : "border-[#e5e7eb] text-[#475569] hover:bg-[#f5f7fa]"
              }`}
            >
              {klass.code}
            </Link>
          ))}

          <form method="get" className="ml-auto flex items-center gap-2">
            {classFilter ? (
              <input type="hidden" name="class" value={classFilter} />
            ) : null}
            <label className="sr-only" htmlFor="progress-search">
              Search students
            </label>
            <input
              id="progress-search"
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search name or ID…"
              className="w-[170px] rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[11.5px] text-[#1e293b] outline-none transition placeholder:text-[#64748b] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
            />
            <button
              type="submit"
              className="rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[11.5px] font-medium text-[#475569] transition hover:bg-[#f5f7fa]"
            >
              Search
            </button>
          </form>
        </div>

        {visible.length === 0 ? (
          <EmptyState title="Nobody matches">
            Clear the search or pick another class. A student appears here as
            soon as they are on a roster you teach.
          </EmptyState>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e5e7eb]">
                {[
                  { label: "Student", className: "" },
                  { label: "Attendance", className: "" },
                  { label: "Last five", className: "hidden md:table-cell" },
                  { label: "Leave", className: "hidden md:table-cell" },
                  { label: "Quizzes", className: "hidden md:table-cell" },
                  { label: "Documents", className: "hidden lg:table-cell" },
                  { label: "Standing", className: "" },
                  { label: "", className: "" },
                ].map((heading) => (
                  <th
                    key={heading.label}
                    className={`pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b] last:pr-0 ${heading.className}`}
                  >
                    {heading.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => {
                const standing = band(row);
                return (
                  <tr
                    key={`${row.classId}-${row.id}`}
                    className="border-b border-[#f1f5f9] align-middle last:border-0"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="text-[12.5px] font-medium text-[#1e293b]">
                        {row.name}
                      </p>
                      <p className="tabular text-[10.5px] text-[#64748b]">
                        {row.number ?? row.email} · {row.classCode}
                      </p>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="tabular w-11 text-[12px] font-semibold text-[#1e293b]">
                          {row.percentage === null
                            ? "—"
                            : `${formatPercent(row.percentage)} %`}
                        </span>
                        <span className="h-1.5 w-10 overflow-hidden rounded-full bg-[#f1f5f9] sm:w-16">
                          <span
                            className={`block h-full rounded-full ${
                              standing.tone === "bad"
                                ? "bg-red-500"
                                : standing.tone === "warn"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                            style={{
                              width: `${Math.min(100, row.percentage ?? 0)}%`,
                            }}
                          />
                        </span>
                      </div>
                      {standing.tone === "bad" ? (
                        <p className="mt-0.5 text-[10px] text-[#92400e]">
                          {row.attended}/{row.held} ·{" "}
                          {sessionsToRecover(row.attended, row.held)} more in a
                          row
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[10px] text-[#64748b]">
                          {row.attended}/{row.held} sessions
                        </p>
                      )}
                    </td>
                    <td className="hidden py-2.5 pr-3 md:table-cell">
                      {row.recent.length === 0 ? (
                        <span className="text-[11px] text-[#64748b]">—</span>
                      ) : (
                        <div
                          className="flex items-center gap-1"
                          title={row.recent
                            .map((mark) => `${mark.date}: ${mark.status}`)
                            .join("\n")}
                        >
                          {row.recent.map((mark) => (
                            <span
                              key={mark.date}
                              className={`h-2.5 w-2.5 rounded-[3px] ${
                                mark.status === "present"
                                  ? "bg-emerald-500"
                                  : mark.status === "late"
                                    ? "bg-amber-500"
                                    : mark.status === "excused"
                                      ? "bg-slate-400"
                                      : "bg-red-500"
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="tabular hidden py-2.5 pr-3 text-[11.5px] text-[#475569] md:table-cell">
                      {row.leaveDays === 0 ? "—" : `${row.leaveDays} d`}
                    </td>
                    <td className="hidden py-2.5 pr-3 text-[11.5px] text-[#475569] md:table-cell">
                      {row.quizzes === 0 ? (
                        "—"
                      ) : (
                        <>
                          {row.quizzes} taken
                          {row.quizAverage !== null ? (
                            <span className="block text-[10px] text-[#64748b]">
                              {row.quizAverage} % average
                            </span>
                          ) : null}
                        </>
                      )}
                    </td>
                    <td className="hidden py-2.5 pr-3 lg:table-cell">
                      {!documentsReady ? (
                        <span className="text-[11px] text-[#64748b]">
                          —
                        </span>
                      ) : row.document ? (
                        <div className="flex items-center gap-2">
                          <span
                            className={`tabular text-[11.5px] ${
                              row.document.days_left <= 30
                                ? "font-semibold text-[#b91c1c]"
                                : row.document.days_left <= 90
                                  ? "text-[#92400e]"
                                  : "text-[#15803d]"
                            }`}
                            title={`${row.document.kind} expires ${row.document.expires_on}`}
                          >
                            {row.document.days_left <= 30
                              ? `${row.document.days_left} d left`
                              : row.document.expires_on}
                          </span>
                          <form action={verifyStudentDocument}>
                            <input
                              type="hidden"
                              name="documentId"
                              value={row.document.document_id}
                            />
                            <button
                              type="submit"
                              className="text-[10.5px] font-medium text-[#1d4ed8] underline"
                              title="Confirm the renewed document"
                            >
                              Verify
                            </button>
                          </form>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#64748b]">
                          No expiry
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={standing.tone}>{standing.label}</Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <Link
                          href={`/faculty/students/${row.id}`}
                          className="whitespace-nowrap text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
                        >
                          Profile &amp; visa
                        </Link>
                        <Link
                          href={`/faculty/messages?with=${row.id}`}
                          className="whitespace-nowrap text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
                        >
                          Message
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="How the standing is worked out" className="mt-5">
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-[#64748b]">
          <li>
            · Attendance is attended sessions ÷ sessions held. A session counts
            as held once it is closed, so an open session never lowers the
            figure. How a Late mark counts is still waiting for the
            university&apos;s rule.
          </li>
          <li>
            · <strong className="font-medium text-[#334155]">At risk</strong> is
            below {ATTENDANCE_THRESHOLD} %.{" "}
            <strong className="font-medium text-[#334155]">Watch</strong> is
            below 85 %, or two absences in the last five sessions. Everything
            else is on track.
          </li>
          <li>
            · Leave days are approved requests only, counted inclusively. The
            last five squares read left to right, newest first: green present,
            amber late, grey excused, red absent.
          </li>
          <li>
            · Quizzes appear once a quiz has been attempted. An empty column
            means no quiz has been set or taken, not a zero.
          </li>
        </ul>
        {scored.length > 0 ? (
          <p className="mt-3 text-[11px] text-[#64748b]">
            Latest closed session:{" "}
            {sessions[0] ? formatDay(sessions[0].session_date) : "—"}.
          </p>
        ) : null}
      </Card>
    </StaffShell>
  );
}
