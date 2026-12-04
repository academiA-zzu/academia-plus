"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

export async function submitQuiz(
  quizId: string,
  answers: Record<string, number>,
) {
  const { supabase, user } = await requireRole("student");

  const { data: questions } = await supabase
    .from("quiz_questions")
    .select("id, correct_index, marks")
    .eq("quiz_id", quizId);

  let score = 0;
  for (const q of questions ?? []) {
    if (answers[q.id] === q.correct_index) score += Number(q.marks ?? 1);
  }

  const { error } = await supabase.from("quiz_attempts").upsert({
    quiz_id: quizId,
    student_id: user.id,
    answers,
    score,
    submitted_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);

  await supabase.from("notifications").insert({
    user_id: user.id,
    kind: "quiz",
    title: "Quiz submitted",
    body: `Score: ${score}`,
    link: "/student/quiz",
  });

  revalidatePath("/student/quiz");
  return score;
}
