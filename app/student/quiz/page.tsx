import { requireRole } from "@/lib/auth";
import { syncStudentReminders } from "@/lib/reminders";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { formatChina } from "@/lib/student";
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

  const now = Date.now();
  const openQuiz = (quizzes ?? []).find(
    (quiz) =>
      !attempted.has(quiz.id) &&
      (!quiz.closes_at || new Date(quiz.closes_at).getTime() > now),
  );

  const { data: questions } = openQuiz
    ? await supabase
        .from("quiz_questions")
        .select("id, prompt, options, marks")
        .eq("quiz_id", openQuiz.id)
        .order("order_no")
    : { data: [] };

  const openCount = (quizzes ?? []).filter(
    (q) =>
      !attempted.has(q.id) &&
      (!q.closes_at || new Date(q.closes_at).getTime() > now),
  ).length;

  return (
    <StudentShell
      profile={profile}
      current="/student/quiz"
      title="Quiz & online exam"
      subtitle="Published quizzes for your classes. Full timed exams are planned for the next version."
    >
      {!quizzes || quizzes.length === 0 ? (
        <Card title="Open work">
          <EmptyState title="No quiz is open right now">
            When a teacher publishes a quiz it will appear here with its closing
            time and your score after submission.
          </EmptyState>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
            {[
              ["Published", "Only quizzes released to your class appear."],
              ["Timed", "The closing time is shown in Zhengzhou time."],
              ["Scored", "Your score is recorded on submission."],
            ].map(([title, line]) => (
              <div
                key={title}
                className="rounded-xl border border-[#eee9df] bg-[#faf8f3] px-3.5 py-3"
              >
                <p className="text-[11.5px] font-medium text-[#3d4a5c]">
                  {title}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#8a8172]">
                  {line}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            {openQuiz && (questions?.length ?? 0) > 0 ? (
              <Card
                title="Open now"
                action={<Badge tone="good">Accepting answers</Badge>}
              >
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
            ) : (
              <Card title="Open work">
                <EmptyState title="Nothing to answer right now">
                  You have attempted every open quiz. New work will appear here
                  as soon as a teacher publishes it.
                </EmptyState>
              </Card>
            )}
          </div>

          <Card
            title="All quizzes"
            action={<Badge tone="info">{openCount} open</Badge>}
          >
            <ul className="divide-y divide-[#f0ece3]">
              {quizzes.map((quiz) => {
                const attempt = attempted.get(quiz.id);
                const closed =
                  quiz.closes_at && new Date(quiz.closes_at).getTime() <= now;
                return (
                  <li key={quiz.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-[#26364c]">
                          {quiz.title}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-[#9a9181]">
                          {
                            (
                              quiz.classes as unknown as {
                                code: string;
                              } | null
                            )?.code
                          }
                          {quiz.closes_at
                            ? ` · closes ${formatChina(quiz.closes_at, {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}`
                            : ""}
                        </p>
                      </div>
                      <Badge
                        tone={
                          attempt?.submitted_at
                            ? "good"
                            : closed
                              ? "neutral"
                              : "warn"
                        }
                      >
                        {attempt?.submitted_at
                          ? `Score ${attempt.score}/${quiz.total_marks}`
                          : closed
                            ? "Closed"
                            : "Open"}
                      </Badge>
                    </div>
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
