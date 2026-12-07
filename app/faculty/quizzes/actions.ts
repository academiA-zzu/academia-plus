"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { chinaLocalToIso } from "@/lib/quiz-core";
import { round2 } from "@/lib/attendance-core";
import { recordAudit } from "@/lib/staff";

export type QuizActionState = { ok: boolean; message: string; id?: string };

export type NewQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
  marks: number;
};

export type NewQuizInput = {
  classId: string;
  title: string;
  description: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number | null;
  questions: NewQuestion[];
};

async function ownedClass(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  facultyId: string,
  classId: string,
) {
  const { data } = await supabase
    .from("classes")
    .select("id, code, name, faculty_id")
    .eq("id", classId)
    .maybeSingle();

  if (!data || data.faculty_id !== facultyId) {
    throw new Error("That class is not assigned to you.");
  }
  return data as { id: string; code: string; name: string };
}

async function ownedQuiz(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  facultyId: string,
  quizId: string,
) {
  const { data } = await supabase
    .from("quizzes")
    .select("id, class_id, title, status, opens_at, closes_at, total_marks")
    .eq("id", quizId)
    .maybeSingle();

  if (!data) throw new Error("That quiz does not exist any more.");
  const klass = await ownedClass(supabase, facultyId, data.class_id as string);
  return { quiz: data, klass };
}

/**
 * Creates a quiz and its questions in one transaction-shaped action.
 *
 * The quiz starts as a draft: a teacher can check the questions before any
 * student sees them, and the student query only ever asks for `open` or
 * `closed`. `total_marks` is summed from the question marks, never typed by
 * hand, so the score shown to a student cannot disagree with the answer key.
 */
export async function createQuiz(
  input: NewQuizInput,
): Promise<QuizActionState> {
  const { supabase, user } = await requireRole("faculty");

  const title = input.title?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  const classId = input.classId ?? "";

  if (!classId) return { ok: false, message: "Choose the class for this quiz." };
  if (title.length < 3) return { ok: false, message: "Write a quiz title." };

  const klass = await ownedClass(supabase, user.id, classId);

  const opensAt = chinaLocalToIso(input.opensAt ?? "");
  const closesAt = chinaLocalToIso(input.closesAt ?? "");

  if (!opensAt) {
    return { ok: false, message: "Choose when the quiz opens (Zhengzhou time)." };
  }
  if (!closesAt) {
    return { ok: false, message: "Choose when the quiz closes (Zhengzhou time)." };
  }
  if (new Date(closesAt).getTime() <= new Date(opensAt).getTime()) {
    return { ok: false, message: "The closing time must be after the opening time." };
  }

  const questions = Array.isArray(input.questions) ? input.questions : [];
  if (questions.length === 0) {
    return { ok: false, message: "Add at least one question." };
  }
  if (questions.length > 50) {
    return { ok: false, message: "Keep a quiz to 50 questions or fewer." };
  }

  const clean: NewQuestion[] = [];
  for (const [index, question] of questions.entries()) {
    const prompt = question.prompt?.trim() ?? "";
    const options = (question.options ?? [])
      .map((option) => option?.trim() ?? "")
      .filter(Boolean);
    const marks = Number(question.marks);

    if (prompt.length < 3) {
      return { ok: false, message: `Question ${index + 1} needs a prompt.` };
    }
    if (options.length < 2) {
      return {
        ok: false,
        message: `Question ${index + 1} needs at least two options.`,
      };
    }
    if (options.length > 6) {
      return {
        ok: false,
        message: `Question ${index + 1} has too many options (maximum six).`,
      };
    }
    if (
      !Number.isInteger(question.correctIndex) ||
      question.correctIndex < 0 ||
      question.correctIndex >= options.length
    ) {
      return {
        ok: false,
        message: `Question ${index + 1} needs one correct option selected.`,
      };
    }
    if (!Number.isFinite(marks) || marks <= 0) {
      return {
        ok: false,
        message: `Question ${index + 1} needs a mark value above zero.`,
      };
    }

    clean.push({
      prompt,
      options,
      correctIndex: question.correctIndex,
      marks: round2(marks),
    });
  }

  const totalMarks = round2(
    clean.reduce((sum, question) => sum + question.marks, 0),
  );
  const duration =
    input.durationMinutes === null || input.durationMinutes === undefined
      ? null
      : Math.max(1, Math.min(600, Math.round(input.durationMinutes)));

  const { data: quiz, error } = await supabase
    .from("quizzes")
    .insert({
      class_id: klass.id,
      title,
      description: description || null,
      opens_at: opensAt,
      closes_at: closesAt,
      duration_minutes: duration,
      total_marks: totalMarks,
      status: "draft",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !quiz) {
    return { ok: false, message: error?.message ?? "Could not create the quiz." };
  }

  const { error: questionError } = await supabase
    .from("quiz_questions")
    .insert(
      clean.map((question, index) => ({
        quiz_id: quiz.id,
        prompt: question.prompt,
        options: question.options,
        correct_index: question.correctIndex,
        marks: question.marks,
        order_no: index + 1,
      })),
    );

  if (questionError) {
    // Do not leave a quiz with no questions behind.
    await supabase.from("quizzes").delete().eq("id", quiz.id);
    return { ok: false, message: questionError.message };
  }

  await recordAudit(supabase, user.id, "create", "quizzes", quiz.id, {
    class: klass.code,
    title,
    questions: clean.length,
    total_marks: totalMarks,
  });

  revalidatePath("/faculty/quizzes");
  revalidatePath("/student/quiz");
  return {
    ok: true,
    id: quiz.id,
    message: `Draft created with ${clean.length} question${clean.length === 1 ? "" : "s"} (${totalMarks} marks). Publish it when it is ready.`,
  };
}

/** draft -> open. A closed quiz cannot be reopened by accident. */
export async function publishQuiz(formData: FormData): Promise<QuizActionState> {
  const { supabase, user } = await requireRole("faculty");
  const id = String(formData.get("quiz_id") ?? "");

  try {
    const { quiz, klass } = await ownedQuiz(supabase, user.id, id);
    if (quiz.status === "closed") {
      return { ok: false, message: "A closed quiz cannot be published again." };
    }
    if (quiz.closes_at && new Date(quiz.closes_at).getTime() <= Date.now()) {
      return {
        ok: false,
        message: "The closing time has already passed. Edit the timetable first.",
      };
    }

    const { error } = await supabase
      .from("quizzes")
      .update({ status: "open" })
      .eq("id", id);

    if (error) return { ok: false, message: error.message };

    await recordAudit(supabase, user.id, "update", "quizzes", id, {
      class: klass.code,
      status: "open",
      title: quiz.title,
    });

    revalidatePath("/faculty/quizzes");
    revalidatePath("/student/quiz");
    return { ok: true, message: "Quiz published. Students can see it now." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not publish.",
    };
  }
}

/** open -> closed. Attempts already submitted stay readable. */
export async function closeQuiz(formData: FormData): Promise<QuizActionState> {
  const { supabase, user } = await requireRole("faculty");
  const id = String(formData.get("quiz_id") ?? "");

  try {
    const { quiz, klass } = await ownedQuiz(supabase, user.id, id);
    if (quiz.status === "draft") {
      return { ok: false, message: "A draft has not been published yet." };
    }

    const { error } = await supabase
      .from("quizzes")
      .update({ status: "closed" })
      .eq("id", id);

    if (error) return { ok: false, message: error.message };

    await recordAudit(supabase, user.id, "update", "quizzes", id, {
      class: klass.code,
      status: "closed",
      title: quiz.title,
    });

    revalidatePath("/faculty/quizzes");
    revalidatePath("/student/quiz");
    return { ok: true, message: "Quiz closed. No further attempts are accepted." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not close.",
    };
  }
}

/** A draft can be removed; a published quiz keeps its students' attempts. */
export async function deleteDraftQuiz(
  formData: FormData,
): Promise<QuizActionState> {
  const { supabase, user } = await requireRole("faculty");
  const id = String(formData.get("quiz_id") ?? "");

  try {
    const { quiz, klass } = await ownedQuiz(supabase, user.id, id);
    if (quiz.status !== "draft") {
      return {
        ok: false,
        message: "Only a draft can be deleted. Close a published quiz instead.",
      };
    }

    const { error } = await supabase.from("quizzes").delete().eq("id", id);
    if (error) return { ok: false, message: error.message };

    await recordAudit(supabase, user.id, "delete", "quizzes", id, {
      class: klass.code,
      title: quiz.title,
    });

    revalidatePath("/faculty/quizzes");
    return { ok: true, message: "Draft deleted." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not delete.",
    };
  }
}
