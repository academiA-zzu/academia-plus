import { after } from "next/server";
import { requireRole } from "@/lib/auth";
import { syncStudentReminders } from "@/lib/reminders";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { QuizAttempt } from "./QuizAttempt";
import { getLocale } from "@/lib/locale";
import { dateLocale, translate } from "@/lib/i18n";

export default async function QuizPage() {
  const { supabase, user, profile } = await requireRole("student");

  // Reminders are for future visits; writing them after the response keeps
  // them from delaying the quiz list.
  after(async () => {
    try {
      await syncStudentReminders(supabase, user.id);
    } catch {
      // The quiz page still renders without a new reminder row.
    }
  });

  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const [{ data: memberships }, { data: attempts }] = await Promise.all([
    supabase
      .from("class_members")
      .select("class_id")
      .eq("student_id", user.id),
    supabase
      .from("quiz_attempts")
      .select("quiz_id, score, submitted_at")
      .eq("student_id", user.id),
  ]);
  const classIds = (memberships ?? []).map((m) => m.class_id);

  const { data: quizzes } = classIds.length
    ? await supabase
        .from("quizzes")
        .select(
          "id, title, description, opens_at, closes_at, total_marks, status, classes(code, name)",
        )
        .in("class_id", classIds)
        .in("status", ["open", "closed"])
        .order("closes_at", { ascending: true })
    : { data: [] };

  const attempted = new Map((attempts ?? []).map((a) => [a.quiz_id, a]));

  const now = Date.now();
  const openQuiz = (quizzes ?? []).find(
    (quiz) =>
      quiz.status === "open" &&
      !attempted.has(quiz.id) &&
      (!quiz.opens_at || new Date(quiz.opens_at).getTime() <= now) &&
      (!quiz.closes_at || new Date(quiz.closes_at).getTime() > now),
  );

  // The answer key stays on the server: students read the question bank through
  // a projection that has no `correct_index` at all
  // (db/fahim-attendance-quiz.sql). Before that migration the projection does
  // not exist yet, so fall back to the plain table, which that schema allows.
  type QuestionRow = {
    id: string;
    prompt: string;
    options: unknown;
    marks: number | string;
  };
  let questions: QuestionRow[] | null = null;

  if (openQuiz) {
    const safe = await supabase
      .from("quiz_questions_public")
      .select("id, prompt, options, marks")
      .eq("quiz_id", openQuiz.id)
      .order("order_no");

    if (
      safe.error &&
      /quiz_questions_public|relation .* does not exist/i.test(safe.error.message)
    ) {
      const legacy = await supabase
        .from("quiz_questions")
        .select("id, prompt, options, marks")
        .eq("quiz_id", openQuiz.id)
        .order("order_no");
      questions = (legacy.data ?? null) as QuestionRow[] | null;
    } else {
      questions = (safe.data ?? null) as QuestionRow[] | null;
    }
  }

  const openCount = (quizzes ?? []).filter(
    (q) =>
      q.status === "open" &&
      !attempted.has(q.id) &&
      (!q.opens_at || new Date(q.opens_at).getTime() <= now) &&
      (!q.closes_at || new Date(q.closes_at).getTime() > now),
  ).length;

  return (
    <StudentShell
      profile={profile}
      current="/student/quiz"
      title={t("Quiz & online exam")}
      subtitle={t(
        "Published quizzes for your classes. Full timed exams are planned for the next version.",
      )}
    >
      {!quizzes || quizzes.length === 0 ? (
        <Card title={t("Open work")}>
          <EmptyState title={t("No quiz is open right now")}>
            {t(
              "When a teacher publishes a quiz it will appear here with its closing time and your score after submission.",
            )}
          </EmptyState>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
            {[
              [
                t("Published"),
                t("Only quizzes released to your class appear."),
              ],
              [t("Timed"), t("The closing time is shown in Zhengzhou time.")],
              [t("Scored"), t("Your score is recorded on submission.")],
            ].map(([title, line]) => (
              <div
                key={title}
                className="rounded-xl border border-[#e8ebef] bg-[#f8fafc] px-3.5 py-3"
              >
                <p className="text-[11.5px] font-medium text-[#334155]">
                  {title}
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#64748b]">
                  {line}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            {openQuiz && (questions?.length ?? 0) > 0 ? (
              <Card
                title={t("Open now")}
                action={<Badge tone="good">{t("Accepting answers")}</Badge>}
              >
                <QuizAttempt
                  quizId={openQuiz.id}
                  title={openQuiz.title}
                  closesAt={openQuiz.closes_at}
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
              <Card title={t("Open work")}>
                <EmptyState title={t("Nothing to answer right now")}>
                  {t(
                    "You have attempted every open quiz. New work will appear here as soon as a teacher publishes it.",
                  )}
                </EmptyState>
              </Card>
            )}
          </div>

          <Card
            title={t("All quizzes")}
            action={
              <Badge tone="info">{t("{n} open", { n: openCount })}</Badge>
            }
          >
            <ul className="divide-y divide-[#eef0f3]">
              {quizzes.map((quiz) => {
                const attempt = attempted.get(quiz.id);
                const closed =
                  quiz.status === "closed" ||
                  (quiz.closes_at &&
                    new Date(quiz.closes_at).getTime() <= now);
                const notYetOpen =
                  !closed &&
                  quiz.opens_at &&
                  new Date(quiz.opens_at).getTime() > now;
                return (
                  <li key={quiz.id} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                          {quiz.title}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                          {
                            (
                              quiz.classes as unknown as {
                                code: string;
                              } | null
                            )?.code
                          }
                          {quiz.opens_at
                            ? ` · ${t("opens {date}", {
                                date: new Date(quiz.opens_at).toLocaleString(
                                  dateLocale(locale),
                                  {
                                    timeZone: "Asia/Shanghai",
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                ),
                              })}`
                            : ""}
                          {quiz.closes_at
                            ? ` · ${t("closes {date}", {
                                date: new Date(quiz.closes_at).toLocaleString(
                                  dateLocale(locale),
                                  {
                                    timeZone: "Asia/Shanghai",
                                    day: "numeric",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                ),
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
                              : notYetOpen
                                ? "info"
                                : "warn"
                        }
                      >
                        {attempt?.submitted_at
                          ? t("Score {a}/{b}", {
                              a: attempt.score,
                              b: quiz.total_marks,
                            })
                          : closed
                            ? t("Closed")
                            : notYetOpen
                              ? t("Opens later")
                              : t("Open")}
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
