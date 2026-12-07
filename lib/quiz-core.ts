/**
 * Quiz scoring, kept pure so the same function the server uses can be tested.
 *
 * The browser never sees `correct_index` (the questions policy only exposes it
 * to staff), and the server recomputes the score from the stored answer key on
 * every submission. A student cannot send a score.
 */
import { round2 } from "@/lib/attendance-core";

export type QuizQuestionKey = {
  id: string;
  correct_index: number | null;
  marks: number | string | null;
};

export type QuizWindow = {
  status: string;
  opens_at: string | null;
  closes_at: string | null;
};

export type QuizScore = {
  score: number;
  correct: number;
  answered: number;
  totalMarks: number;
};

export function scoreQuiz(
  questions: QuizQuestionKey[],
  answers: Record<string, number>,
): QuizScore {
  let score = 0;
  let correct = 0;
  let totalMarks = 0;

  for (const question of questions) {
    const marks = Number(question.marks ?? 0) || 0;
    totalMarks += marks;
    const answer = answers[question.id];
    if (
      typeof answer === "number" &&
      Number.isInteger(answer) &&
      question.correct_index !== null &&
      answer === question.correct_index
    ) {
      score += marks;
      correct += 1;
    }
  }

  return {
    score: round2(score),
    correct,
    answered: Object.keys(answers).length,
    totalMarks: round2(totalMarks),
  };
}

/** Status and timetable, checked together, because either one can close a quiz. */
export function isQuizOpen(quiz: QuizWindow, now: Date = new Date()) {
  if (quiz.status !== "open") return false;
  if (quiz.opens_at && new Date(quiz.opens_at).getTime() > now.getTime()) {
    return false;
  }
  if (quiz.closes_at && new Date(quiz.closes_at).getTime() <= now.getTime()) {
    return false;
  }
  return true;
}

/**
 * Turns a `datetime-local` value (the user sees Zhengzhou time) into an ISO
 * instant. `datetime-local` has no timezone, so it must be interpreted as
 * UTC+8 explicitly; otherwise the browser's own zone silently changes the
 * deadline by hours.
 */
export function chinaLocalToIso(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  const date = new Date(`${withSeconds}+08:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** The inverse, for filling a `datetime-local` input from a stored instant. */
export function isoToChinaLocal(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
