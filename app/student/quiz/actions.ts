"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { isQuizOpen, scoreQuiz } from "@/lib/quiz-core";

export type QuizSubmitResult = {
  ok: boolean;
  score?: number;
  totalMarks?: number;
  message: string;
};

/** Only integer, non-negative option indexes leave this process. */
function cleanAnswers(answers: Record<string, number> | null | undefined) {
  const clean: Record<string, number> = {};
  for (const [key, value] of Object.entries(answers ?? {})) {
    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < 100
    ) {
      clean[key] = value;
    }
  }
  return clean;
}

/** True when PostgREST answered "there is no such function yet". */
function isMissingFunction(error: { code?: string; message?: string }) {
  return (
    error.code === "PGRST202" ||
    error.code === "42883" ||
    /could not find the function|function .* does not exist/i.test(
      error.message ?? "",
    )
  );
}

function alreadySubmitted(message: string) {
  return /already|duplicate|submitted|once/i.test(message);
}

async function notify(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  userId: string,
  score: number,
  total: number,
) {
  // A convenience alert; a missing notifications policy must not lose the
  // score that is already stored.
  try {
    await supabase.from("notifications").insert({
      user_id: userId,
      kind: "quiz",
      title: "Quiz submitted",
      body: `Score: ${score} / ${total}`,
      link: "/student/quiz",
    });
  } catch {
    // Ignore.
  }
}

/**
 * Submits one quiz attempt.
 *
 * The browser sends only question ids and option indexes. On a database where
 * db/fahim-attendance-quiz.sql has run, `submit_quiz` checks the timetable, the
 * roster and the unique attempt, then recomputes the score from the answer key
 * and inserts once — the key never leaves Postgres. On an older database the
 * same checks run here, and the score is still computed on the server.
 */
export async function submitQuiz(
  quizId: string,
  answers: Record<string, number>,
): Promise<QuizSubmitResult> {
  const { supabase, user } = await requireRole("student");

  if (!quizId) return { ok: false, message: "That quiz does not exist." };

  const clean = cleanAnswers(answers);
  if (Object.keys(clean).length === 0) {
    return { ok: false, message: "Answer every question before submitting." };
  }

  const { data: rpc, error: rpcError } = await supabase.rpc("submit_quiz", {
    p_quiz: quizId,
    p_answers: clean,
  });

  if (!rpcError) {
    const payload = (rpc ?? {}) as {
      score?: number;
      total_marks?: number;
    };
    const score = Number(payload.score ?? 0);
    const totalMarks = Number(payload.total_marks ?? 0);

    await notify(supabase, user.id, score, totalMarks);
    revalidatePath("/student/quiz");
    revalidatePath("/student");

    return {
      ok: true,
      score,
      totalMarks,
      message: `Submitted. You scored ${score} of ${totalMarks}.`,
    };
  }

  if (alreadySubmitted(rpcError.message ?? "")) {
    return {
      ok: false,
      message: "You have already submitted this quiz. Only one attempt is allowed.",
    };
  }

  if (!isMissingFunction(rpcError)) {
    return { ok: false, message: rpcError.message };
  }

  // Pre-migration fallback. The schema still lets a student read the questions
  // of an open quiz, so the same scoring can be done here. Once the migration
  // has run this branch is never reached, because `submit_quiz` exists.
  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select("id, class_id, status, opens_at, closes_at, total_marks")
    .eq("id", quizId)
    .maybeSingle();

  if (quizError || !quiz) {
    return { ok: false, message: "That quiz is not available to you." };
  }

  if (!isQuizOpen(quiz)) {
    return {
      ok: false,
      message:
        "This quiz is not open. It may not have started yet, or the closing time has passed.",
    };
  }

  const { data: membership } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("class_id", quiz.class_id)
    .eq("student_id", user.id)
    .maybeSingle();

  if (!membership) {
    return { ok: false, message: "You are not on this class roster." };
  }

  const { data: questions, error: questionError } = await supabase
    .from("quiz_questions")
    .select("id, correct_index, marks")
    .eq("quiz_id", quizId);

  if (questionError) {
    return { ok: false, message: questionError.message };
  }

  if (!questions || questions.length === 0) {
    return { ok: false, message: "This quiz has no questions yet." };
  }

  const everyQuestion = questions.every(
    (question) => clean[question.id as string] !== undefined,
  );
  if (!everyQuestion) {
    return { ok: false, message: "Answer every question before submitting." };
  }

  const result = scoreQuiz(
    questions.map((question) => ({
      id: question.id as string,
      correct_index:
        question.correct_index === null
          ? null
          : Number(question.correct_index),
      marks: question.marks as number | string | null,
    })),
    clean,
  );

  const { error } = await supabase.from("quiz_attempts").insert({
    quiz_id: quizId,
    student_id: user.id,
    answers: clean,
    score: result.score,
    submitted_at: new Date().toISOString(),
  });

  if (error) {
    if (error.code === "23505" || alreadySubmitted(error.message)) {
      return {
        ok: false,
        message:
          "You have already submitted this quiz. Only one attempt is allowed.",
      };
    }
    return { ok: false, message: error.message };
  }

  await notify(supabase, user.id, result.score, result.totalMarks);
  revalidatePath("/student/quiz");
  revalidatePath("/student");

  return {
    ok: true,
    score: result.score,
    totalMarks: result.totalMarks,
    message: `Submitted. You scored ${result.score} of ${result.totalMarks}.`,
  };
}
