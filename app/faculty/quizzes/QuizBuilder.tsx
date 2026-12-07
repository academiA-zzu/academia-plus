"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createQuiz,
  type NewQuestion,
  type QuizActionState,
} from "./actions";
import { field, label, primaryButton, quietButton } from "@/components/ui";
import { isoToChinaLocal } from "@/lib/quiz-core";

export type QuizClassOption = {
  id: string;
  code: string;
  name: string;
  students: number;
};

type DraftQuestion = {
  key: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  marks: string;
};

function blankQuestion(): DraftQuestion {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    marks: "1",
  };
}

function chinaLocalNow(offsetDays = 0) {
  return isoToChinaLocal(
    new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000).toISOString(),
  );
}

/**
 * Builds a quiz on the teacher's screen. The browser never decides the score:
 * it sends the question set, and the server stores the answer key and sums the
 * marks. Questions are added and removed locally, then one server action saves
 * the whole draft.
 */
export function QuizBuilder({ classes }: { classes: QuizClassOption[] }) {
  const router = useRouter();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [opensAt, setOpensAt] = useState("");
  const [closesAt, setClosesAt] = useState("");
  const [duration, setDuration] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    blankQuestion(),
  ]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<QuizActionState | null>(null);

  useEffect(() => {
    setOpensAt(chinaLocalNow(0));
    setClosesAt(chinaLocalNow(7));
  }, []);

  function updateQuestion(key: string, patch: Partial<DraftQuestion>) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key ? { ...question, ...patch } : question,
      ),
    );
  }

  function updateOption(key: string, index: number, value: string) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.key !== key) return question;
        const options = [...question.options];
        options[index] = value;
        return { ...question, options };
      }),
    );
  }

  function addOption(key: string) {
    setQuestions((current) =>
      current.map((question) =>
        question.key === key && question.options.length < 6
          ? { ...question, options: [...question.options, ""] }
          : question,
      ),
    );
  }

  function removeOption(key: string, index: number) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.key !== key || question.options.length <= 2) {
          return question;
        }
        const options = question.options.filter((_, i) => i !== index);
        const correctIndex =
          question.correctIndex >= options.length
            ? options.length - 1
            : question.correctIndex;
        return { ...question, options, correctIndex };
      }),
    );
  }

  async function submit() {
    setBusy(true);
    setResult(null);

    const payload: NewQuestion[] = questions.map((question) => ({
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      marks: Number(question.marks),
    }));

    const response = await createQuiz({
      classId,
      title,
      description,
      opensAt,
      closesAt,
      durationMinutes: duration ? Number(duration) : null,
      questions: payload,
    });

    setResult(response);
    setBusy(false);

    if (response.ok) {
      setTitle("");
      setDescription("");
      setDuration("");
      setQuestions([blankQuestion()]);
      router.refresh();
    }
  }

  const totalMarks = questions.reduce((sum, question) => {
    const marks = Number(question.marks);
    return sum + (Number.isFinite(marks) && marks > 0 ? marks : 0);
  }, 0);

  if (classes.length === 0) {
    return (
      <p className="text-[12px] leading-relaxed text-[#64748b]">
        A quiz belongs to a class. Once an administrator assigns you a class,
        the builder appears here.
      </p>
    );
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="quiz-class">
            Class
          </label>
          <select
            id="quiz-class"
            value={classId}
            onChange={(event) => setClassId(event.target.value)}
            className={field}
          >
            {classes.map((klass) => (
              <option key={klass.id} value={klass.id}>
                {klass.code} — {klass.name} ({klass.students} students)
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className={label} htmlFor="quiz-title">
            Title
          </label>
          <input
            id="quiz-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Week 6 — Requirements engineering"
            className={field}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={label} htmlFor="quiz-description">
            Description (optional)
          </label>
          <textarea
            id="quiz-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="What the quiz covers, and anything students should know."
            className={field}
          />
        </div>

        <div>
          <label className={label} htmlFor="quiz-opens">
            Opens (Zhengzhou time)
          </label>
          <input
            id="quiz-opens"
            type="datetime-local"
            value={opensAt}
            onChange={(event) => setOpensAt(event.target.value)}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="quiz-closes">
            Closes (Zhengzhou time)
          </label>
          <input
            id="quiz-closes"
            type="datetime-local"
            value={closesAt}
            onChange={(event) => setClosesAt(event.target.value)}
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="quiz-duration">
            Time limit in minutes (optional)
          </label>
          <input
            id="quiz-duration"
            type="number"
            min={1}
            max={600}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            placeholder="e.g. 20"
            className={field}
          />
        </div>
        <div className="flex items-end">
          <p className="tabular text-[12px] text-[#475569]">
            Total marks:{" "}
            <span className="font-semibold text-[#0f172a]">
              {Math.round(totalMarks * 100) / 100}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {questions.map((question, questionIndex) => (
          <fieldset
            key={question.key}
            className="rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <legend className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
                Question {questionIndex + 1}
              </legend>
              {questions.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((current) =>
                      current.filter((row) => row.key !== question.key),
                    )
                  }
                  className="text-[11px] font-medium text-red-700 hover:underline"
                >
                  Remove
                </button>
              ) : null}
            </div>

            <label className={label} htmlFor={`prompt-${question.key}`}>
              Prompt
            </label>
            <input
              id={`prompt-${question.key}`}
              value={question.prompt}
              onChange={(event) =>
                updateQuestion(question.key, { prompt: event.target.value })
              }
              placeholder="What is a use case?"
              className={field}
            />

            <div className="mt-3 space-y-2">
              {question.options.map((option, optionIndex) => (
                <div
                  key={optionIndex}
                  className="flex items-center gap-2.5 rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-1.5"
                >
                  <input
                    type="radio"
                    name={`correct-${question.key}`}
                    checked={question.correctIndex === optionIndex}
                    onChange={() =>
                      updateQuestion(question.key, {
                        correctIndex: optionIndex,
                      })
                    }
                    aria-label={`Option ${optionIndex + 1} is correct`}
                    className="accent-[#1d4ed8]"
                  />
                  <input
                    value={option}
                    onChange={(event) =>
                      updateOption(question.key, optionIndex, event.target.value)
                    }
                    placeholder={`Option ${optionIndex + 1}`}
                    aria-label={`Option ${optionIndex + 1}`}
                    className="w-full bg-transparent text-[12.5px] text-[#1e293b] outline-none"
                  />
                  {question.options.length > 2 ? (
                    <button
                      type="button"
                      onClick={() => removeOption(question.key, optionIndex)}
                      className="text-[10.5px] text-[#94a3b8] hover:text-red-700"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              {question.options.length < 6 ? (
                <button
                  type="button"
                  onClick={() => addOption(question.key)}
                  className={quietButton}
                >
                  Add option
                </button>
              ) : null}
              <label className="flex items-center gap-2 text-[11px] text-[#64748b]">
                Marks
                <input
                  type="number"
                  min={0.25}
                  step={0.25}
                  value={question.marks}
                  onChange={(event) =>
                    updateQuestion(question.key, { marks: event.target.value })
                  }
                  className="tabular w-20 rounded-lg border border-[#e2e8f0] bg-white px-2 py-1 text-[12px] text-[#1e293b] outline-none focus:border-[#1d4ed8]"
                />
              </label>
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setQuestions((current) => [...current, blankQuestion()])}
          className={quietButton}
        >
          Add question
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void submit()}
          className={primaryButton}
        >
          {busy ? "Saving draft…" : "Save as draft"}
        </button>
        {result ? (
          <p
            role="status"
            className={`text-[11.5px] leading-snug ${
              result.ok ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {result.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
