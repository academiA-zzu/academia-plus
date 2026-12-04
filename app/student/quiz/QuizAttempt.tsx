"use client";

import { useState } from "react";
import { submitQuiz } from "./actions";

type Question = {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
};

export function QuizAttempt({
  quizId,
  title,
  questions,
}: {
  quizId: string;
  title: string;
  questions: Question[];
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [score, setScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="mt-3 space-y-4">
        {questions.map((q, index) => (
          <fieldset key={q.id}>
            <legend className="text-sm font-medium">
              {index + 1}. {q.prompt}
              <span className="ml-2 text-xs text-slate-400">
                ({q.marks} marks)
              </span>
            </legend>
            <div className="mt-2 space-y-1">
              {q.options.map((option, optionIndex) => (
                <label
                  key={optionIndex}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === optionIndex}
                    onChange={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: optionIndex }))
                    }
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <button
        type="button"
        disabled={busy || score !== null}
        onClick={async () => {
          setBusy(true);
          const result = await submitQuiz(quizId, answers);
          setScore(result);
          setBusy(false);
        }}
        className="mt-4 rounded-lg bg-[#0b4a8f] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Submitting…" : score !== null ? "Submitted" : "Submit quiz"}
      </button>
      {score !== null ? (
        <p className="mt-2 text-sm font-medium text-emerald-700">
          Score: {score}
        </p>
      ) : null}
    </div>
  );
}
