import { describe, expect, it } from "vitest";
import {
  chinaLocalToIso,
  isQuizOpen,
  isoToChinaLocal,
  scoreQuiz,
} from "../lib/quiz-core";

const questions = [
  { id: "q1", correct_index: 2, marks: 2 },
  { id: "q2", correct_index: 0, marks: 1 },
  { id: "q3", correct_index: 3, marks: 1 },
];

describe("scoreQuiz", () => {
  it("adds the marks of every correct answer", () => {
    expect(
      scoreQuiz(questions, { q1: 2, q2: 0, q3: 3 }),
    ).toEqual({ score: 4, correct: 3, answered: 3, totalMarks: 4 });
  });

  it("scores a partial attempt honestly", () => {
    expect(
      scoreQuiz(questions, { q1: 2, q2: 1, q3: 0 }),
    ).toEqual({ score: 2, correct: 1, answered: 3, totalMarks: 4 });
  });

  it("does not award a mark for an unanswered question", () => {
    expect(
      scoreQuiz(questions, { q1: 2 }),
    ).toEqual({ score: 2, correct: 1, answered: 1, totalMarks: 4 });
  });

  it("accepts marks stored as numeric strings from Postgres", () => {
    expect(
      scoreQuiz(
        [{ id: "q1", correct_index: 0, marks: "2.50" }],
        { q1: 0 },
      ).score,
    ).toBe(2.5);
  });

  it("never scores a question whose key is missing", () => {
    expect(
      scoreQuiz([{ id: "q1", correct_index: null, marks: 2 }], { q1: 0 }),
    ).toEqual({ score: 0, correct: 0, answered: 1, totalMarks: 2 });
  });
});

describe("quiz timetable", () => {
  const now = new Date("2026-12-07T10:00:00.000Z");

  it("is open when status, opening and closing all agree", () => {
    expect(
      isQuizOpen(
        {
          status: "open",
          opens_at: "2026-12-07T09:00:00.000Z",
          closes_at: "2026-12-07T11:00:00.000Z",
        },
        now,
      ),
    ).toBe(true);
  });

  it("is closed before its opening time", () => {
    expect(
      isQuizOpen(
        {
          status: "open",
          opens_at: "2026-12-07T10:01:00.000Z",
          closes_at: "2026-12-07T11:00:00.000Z",
        },
        now,
      ),
    ).toBe(false);
  });

  it("is closed at the exact closing instant", () => {
    expect(
      isQuizOpen(
        {
          status: "open",
          opens_at: "2026-12-07T09:00:00.000Z",
          closes_at: "2026-12-07T10:00:00.000Z",
        },
        now,
      ),
    ).toBe(false);
  });

  it("is closed when the status is draft or closed", () => {
    for (const status of ["draft", "closed"]) {
      expect(
        isQuizOpen({ status, opens_at: null, closes_at: null }, now),
      ).toBe(false);
    }
  });
});

describe("Zhengzhou time conversion", () => {
  it("reads datetime-local as UTC+8, not as the server's zone", () => {
    expect(chinaLocalToIso("2026-12-07T10:00")).toBe(
      "2026-12-07T02:00:00.000Z",
    );
  });

  it("round-trips through the local input format", () => {
    expect(isoToChinaLocal("2026-12-07T02:00:00.000Z")).toBe(
      "2026-12-07T10:00",
    );
  });

  it("returns null for an empty or invalid value", () => {
    expect(chinaLocalToIso("")).toBeNull();
    expect(chinaLocalToIso("not a date")).toBeNull();
    expect(isoToChinaLocal(null)).toBe("");
  });
});
