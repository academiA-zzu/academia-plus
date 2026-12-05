import { requireRole } from "@/lib/auth";
import { syncStudentReminders } from "@/lib/reminders";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { QuizAttempt } from "./QuizAttempt";

export default async function QuizPage() {
  const { supabase, user, profile } = await requireRole("student");
  await syncStudentReminders(supabase, user.id);

  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", user.id);
  const classIds = (memberships ?? []).map((m) => m.class_id);

  const { data: quizzes } = classIds.length
    ? await supabase
        .from("quizzes")
        .select(
          "id, title, description, closes_at, total_marks, status, classes(code, name)",
        )
        .in("class_id", classIds)
        .eq("status", "published")
        .order("closes_at", { ascending: true })
    : { data: [] };

  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("quiz_id, score, submitted_at")
    .eq("student_id", user.id);
  const attempted = new Map((attempts ?? []).map((a) => [a.quiz_id, a]));

  const openQuiz = quizzes?.[0];
  const { data: questions } = openQuiz
    ? await supabase
        .from("quiz_questions")
        .select("id, prompt, options, marks")
        .eq("quiz_id", openQuiz.id)
        .order("order_no")
    : { data: [] };

  return (
    <StudentShell
      profile={profile}
      current="/student/quiz"
      title="Quiz & online exam"
      subtitle="Published quizzes for your classes. Full timed exams are planned for the next version."
    >
      {!quizzes || quizzes.length === 0 ? (
        <EmptyState title="No quiz is open right now">
          When a teacher publishes a quiz it will appear here with its closing
          time and your score after submission.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {openQuiz &&
          !attempted.has(openQuiz.id) &&
          (questions?.length ?? 0) > 0 ? (
            <Card title="Open now">
              <QuizAttempt
                quizId={openQuiz.id}
                title={openQuiz.title}
                questions={(questions ?? []).map((q) => ({
                  id: q.id,
                  prompt: q.prompt,
                  options: Array.isArray(q.options)
                    ? (q.options as string[])
                    : [],
                  marks: Number(q.marks),
                }))}
              />
            </Card>
          ) : null}

          <Card title="All quizzes">
            <ul className="divide-y divide-slate-100">
              {quizzes.map((quiz) => {
                const attempt = attempted.get(quiz.id);
                return (
                  <li
                    key={quiz.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{quiz.title}</p>
                      <p className="text-xs text-slate-500">
                        {
                          (quiz.classes as unknown as { code: string } | null)
                            ?.code
                        }
                        {quiz.closes_at
                          ? ` · closes ${new Date(quiz.closes_at).toLocaleString()}`
                          : ""}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-600">
                      {attempt?.submitted_at
                        ? `Score ${attempt.score} / ${quiz.total_marks}`
                        : "Not attempted"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </StudentShell>
  );
}
