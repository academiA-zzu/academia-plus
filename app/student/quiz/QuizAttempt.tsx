"use client";

import { useState } from "react";
import { submitQuiz, type QuizSubmitResult } from "./actions";
import { useT } from "@/components/LocaleProvider";

type Question = {
  id: string;
  prompt: string;
  options: string[];
  marks: number;
};

export function QuizAttempt({
  quizId,
  title,
  closesAt,
  questions,
}: {
  quizId: string;
  title: string;
  closesAt: string | null;
  questions: Question[];
}) {
  const t = useT();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const answered = Object.keys(answers).length;
  const submitted = result?.ok === true;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-[16px] font-semibold text-[#0f172a]">
          {title}
        </h2>
        <span className="tabular text-[10.5px] text-[#8a94a3]">
          {t("{a} / {b} answered", {
            a: answered,
            b: questions.length,
          })}
        </span>
      </div>

      {closesAt ? (
        <p className="mt-1 text-[10.5px] text-[#92400e]">
          {t("One attempt only. Closes {date}.", {
            date: new Date(closesAt).toLocaleString("en-GB", {
              timeZone: "Asia/Shanghai",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            }),
          })}
        </p>
      ) : null}

      <div className="mt-4 space-y-4">
        {questions.map((q, index) => (
          <fieldset
            key={q.id}
            className="rounded-xl border border-[#e8ebef] bg-[#fdfcf8] p-3.5"
          >
            <legend className="px-1 text-[12.5px] font-medium text-[#1e293b]">
              {index + 1}. {q.prompt}
              <span className="ml-2 text-[10.5px] font-normal text-[#94a3b8]">
                {q.marks} {q.marks === 1 ? t("mark") : t("marks")}
              </span>
            </legend>
            <div className="mt-2 space-y-1">
              {q.options.map((option, optionIndex) => {
                const selected = answers[q.id] === optionIndex;
                return (
                  <label
                    key={optionIndex}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] transition ${
                      selected
                        ? "border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]"
                        : "border-transparent text-[#475569] hover:bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={selected}
                      disabled={submitted}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optionIndex }))
                      }
                      className="accent-[#1d4ed8]"
                    />
                    {option}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || submitted || answered < questions.length}
          onClick={async () => {
            setBusy(true);
            const response = await submitQuiz(quizId, answers);
            setResult(response);
            setBusy(false);
          }}
          className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12.5px] font-medium text-white transition hover:bg-[#1e40af] disabled:opacity-45"
        >
          {busy
            ? t("Submitting…")
            : submitted
              ? t("Submitted")
              : t("Submit quiz")}
        </button>
        {result?.ok ? (
          <p className="text-[12.5px] font-medium text-emerald-700">
            {t("Score: {n}", { n: result.score ?? 0 })} /{" "}
            {result.totalMarks ?? "—"}
          </p>
        ) : result ? (
          <p className="text-[11.5px] text-red-700">{result.message}</p>
        ) : answered < questions.length ? (
          <p className="text-[11px] text-[#8a94a3]">
            {t("Answer every question to submit.")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
