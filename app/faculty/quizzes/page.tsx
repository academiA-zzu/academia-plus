import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { formatStamp, getFacultyClasses } from "@/lib/staff";
import { QuizBuilder } from "./QuizBuilder";
import {
  closeQuiz,
  deleteDraftQuiz,
  publishQuiz,
} from "./actions";

type QuizRow = {
  id: string;
  class_id: string;
  title: string;
  description: string | null;
  opens_at: string | null;
  closes_at: string | null;
  duration_minutes: number | null;
  total_marks: number;
  status: string;
  classes: { code: string; name: string } | null;
};

type AttemptRow = {
  id: string;
  quiz_id: string;
  student_id: string;
  score: number | null;
  submitted_at: string | null;
  profiles: {
    full_name: string | null;
    email: string;
    student_no: string | null;
  } | null;
};

/** A student's one attempt is the record; a missing row is not a zero. */
function averageScore(rows: AttemptRow[]) {
  const scores = rows
    .map((row) => (row.score === null ? null : Number(row.score)))
    .filter((value): value is number => value !== null);
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((sum, value) => sum + value, 0) / scores.length) * 100) / 100;
}

export default async function FacultyQuizzesPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);
  const classIds = classes.map((klass) => klass.id);

  const { data: quizData } = classIds.length
    ? await supabase
        .from("quizzes")
        .select(
          "id, class_id, title, description, opens_at, closes_at, duration_minutes, total_marks, status, classes(code, name)",
        )
        .in("class_id", classIds)
        .order("created_at", { ascending: false })
    : { data: [] as unknown[] };

  const quizzes = ((quizData ?? []) as unknown as QuizRow[]).sort((a, b) => {
    const order: Record<string, number> = { open: 0, draft: 1, closed: 2 };
    return (order[a.status] ?? 3) - (order[b.status] ?? 3);
  });

  const quizIds = quizzes.map((quiz) => quiz.id);

  const [{ data: attemptData }, { data: questionData }] = await Promise.all([
    quizIds.length
      ? supabase
          .from("quiz_attempts")
          .select(
            "id, quiz_id, student_id, score, submitted_at, profiles(full_name, email, student_no)",
          )
          .in("quiz_id", quizIds)
          .order("submitted_at", { ascending: false })
      : Promise.resolve({ data: [] as unknown[] }),
    quizIds.length
      ? supabase.from("quiz_questions").select("quiz_id").in("quiz_id", quizIds)
      : Promise.resolve({ data: [] as unknown[] }),
  ]);

  const attempts = (attemptData ?? []) as unknown as AttemptRow[];
  const attemptsByQuiz = new Map<string, AttemptRow[]>();
  for (const attempt of attempts) {
    const list = attemptsByQuiz.get(attempt.quiz_id) ?? [];
    list.push(attempt);
    attemptsByQuiz.set(attempt.quiz_id, list);
  }

  const questionCount = new Map<string, number>();
  for (const row of (questionData ?? []) as { quiz_id: string }[]) {
    questionCount.set(row.quiz_id, (questionCount.get(row.quiz_id) ?? 0) + 1);
  }

  const open = quizzes.filter((quiz) => quiz.status === "open").length;
  const drafts = quizzes.filter((quiz) => quiz.status === "draft").length;
  const submitted = attempts.filter((attempt) => attempt.submitted_at).length;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Quizzes"
      subtitle="Build a quiz, set its opening and closing time, publish it, and read every attempt."
      current="/faculty/quizzes"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open now" value={open} tone={open > 0 ? "good" : "neutral"} />
        <Stat label="Drafts" value={drafts} hint="Only you can see these" />
        <Stat label="Quizzes" value={quizzes.length} hint="Across your classes" />
        <Stat
          label="Attempts"
          value={submitted}
          hint={attempts.length > submitted ? `${attempts.length - submitted} in progress` : "Submitted"}
        />
      </div>

      <div className="mt-5 space-y-5">
        <Card title="Create a quiz">
          <QuizBuilder
            classes={classes.map((klass) => ({
              id: klass.id,
              code: klass.code,
              name: klass.name,
              students: klass.students,
            }))}
          />
        </Card>

        <Card
          title="Your quizzes"
          action={
            <span className="tabular text-[11px] text-[#8a94a3]">
              {quizzes.length} total
            </span>
          }
        >
          {quizzes.length === 0 ? (
            <EmptyState title="No quiz yet">
              Build the first one above. It stays a draft until you publish it,
              so students never see half-written questions.
            </EmptyState>
          ) : (
            <div className="space-y-4">
              {quizzes.map((quiz) => {
                const list = attemptsByQuiz.get(quiz.id) ?? [];
                const average = averageScore(list);
                return (
                  <section
                    key={quiz.id}
                    className="rounded-xl border border-[#e5e7eb] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[13px] font-semibold text-[#1e293b]">
                            {quiz.title}
                          </h3>
                          <Badge
                            tone={
                              quiz.status === "open"
                                ? "good"
                                : quiz.status === "draft"
                                  ? "info"
                                  : "neutral"
                            }
                          >
                            {quiz.status}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[10.5px] text-[#8a94a3]">
                          {quiz.classes?.code ?? "Class"} ·{" "}
                          {questionCount.get(quiz.id) ?? 0} questions ·{" "}
                          {Number(quiz.total_marks)} marks
                          {quiz.duration_minutes
                            ? ` · ${quiz.duration_minutes} min`
                            : ""}
                        </p>
                        <p className="tabular mt-1 text-[10.5px] text-[#64748b]">
                          Opens {formatStamp(quiz.opens_at)} · closes{" "}
                          {formatStamp(quiz.closes_at)}
                        </p>
                        {quiz.description ? (
                          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-[#64748b]">
                            {quiz.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {quiz.status === "draft" ? (
                          <>
                            <ActionButton
                              action={publishQuiz}
                              label="Publish"
                              pendingLabel="Publishing…"
                              tone="primary"
                              hidden={{ quiz_id: quiz.id }}
                            />
                            <ActionButton
                              action={deleteDraftQuiz}
                              label="Delete"
                              pendingLabel="…"
                              tone="danger"
                              confirm="Delete this draft and its questions?"
                              hidden={{ quiz_id: quiz.id }}
                            />
                          </>
                        ) : null}
                        {quiz.status === "open" ? (
                          <ActionButton
                            action={closeQuiz}
                            label="Close now"
                            pendingLabel="Closing…"
                            hidden={{ quiz_id: quiz.id }}
                          />
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a94a3]">
                          Attempts
                        </p>
                        <p className="tabular text-[15px] font-semibold text-[#0f172a]">
                          {list.length}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a94a3]">
                          Average
                        </p>
                        <p className="tabular text-[15px] font-semibold text-[#0f172a]">
                          {average === null ? "—" : `${average} / ${Number(quiz.total_marks)}`}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#f8fafc] px-3 py-2">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#8a94a3]">
                          Highest
                        </p>
                        <p className="tabular text-[15px] font-semibold text-[#0f172a]">
                          {list.length === 0
                            ? "—"
                            : `${Math.max(...list.map((row) => Number(row.score ?? 0)))} / ${Number(quiz.total_marks)}`}
                        </p>
                      </div>
                    </div>

                    {list.length === 0 ? (
                      <p className="mt-3 text-[11.5px] leading-relaxed text-[#64748b]">
                        No attempt yet. A student who has not answered is not a
                        zero; it stays blank until the quiz closes.
                      </p>
                    ) : (
                      <details className="mt-3 rounded-lg border border-[#f1f5f9] bg-white">
                        <summary className="cursor-pointer px-3 py-2 text-[11.5px] font-medium text-[#1d4ed8]">
                          Show all {list.length} attempt
                          {list.length === 1 ? "" : "s"}
                        </summary>
                        <div className="overflow-x-auto px-3 pb-3">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="border-b border-[#e5e7eb]">
                                <th className="pb-1.5 pr-3 text-[10px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                                  Student
                                </th>
                                <th className="pb-1.5 pr-3 text-[10px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                                  Score
                                </th>
                                <th className="pb-1.5 text-right text-[10px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                                  Submitted
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {list.map((attempt) => (
                                <tr
                                  key={attempt.id}
                                  className="border-b border-[#f1f5f9] last:border-0"
                                >
                                  <td className="py-1.5 pr-3">
                                    <p className="text-[11.5px] font-medium text-[#1e293b]">
                                      {attempt.profiles?.full_name ??
                                        attempt.profiles?.email ??
                                        "Student"}
                                    </p>
                                    <p className="tabular text-[10px] text-[#8a94a3]">
                                      {attempt.profiles?.student_no ??
                                        attempt.profiles?.email ??
                                        ""}
                                    </p>
                                  </td>
                                  <td className="tabular py-1.5 pr-3 text-[11.5px] font-semibold text-[#1e293b]">
                                    {attempt.score === null
                                      ? "—"
                                      : `${Number(attempt.score)} / ${Number(quiz.total_marks)}`}
                                  </td>
                                  <td className="tabular py-1.5 text-right text-[10.5px] text-[#64748b]">
                                    {formatStamp(attempt.submitted_at)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
