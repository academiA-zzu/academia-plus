"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { field, label, primaryButton, quietButton } from "@/components/ui";
import { publishNotice } from "../actions";
import { summariseNoticeDraft } from "./actions";

type ClassOption = { id: string; code: string; name: string };

/**
 * The notice composer.
 *
 * Writing and summarising are deliberately separate: the teacher writes the
 * notice, asks for a summary, edits the summary, then publishes. The summary is
 * stored once in `notices.ai_summary` and labelled as AI-assisted on the
 * student screen.
 */
export function NoticeComposer({ classes }: { classes: ClassOption[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [summarising, setSummarising] = useState(false);
  const [message, setMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  async function summarise() {
    setSummarising(true);
    setMessage(null);
    try {
      const result = await summariseNoticeDraft(title, body);
      if (result.ok && result.summary) {
        setSummary(result.summary);
        setMessage({ ok: true, text: result.message });
      } else {
        setMessage({ ok: false, text: result.message });
      }
    } catch (error) {
      setMessage({
        ok: false,
        text:
          error instanceof Error
            ? error.message
            : "Could not generate a summary.",
      });
    } finally {
      setSummarising(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    try {
      const formData = new FormData(form);
      const result = await publishNotice(formData);
      setMessage({ ok: result.ok, text: result.message });
      if (result.ok) {
        setTitle("");
        setBody("");
        setSummary("");
        form.reset();
        router.refresh();
      }
    } catch (error) {
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Could not publish.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (classes.length === 0) {
    return (
      <p className="text-[12px] leading-relaxed text-[#64748b]">
        You need a class before you can publish.
      </p>
    );
  }

  return (
    <form onSubmit={submit} method="post" className="space-y-3">
      <label className={label} htmlFor="notice-class">
        Class
      </label>
      <select id="notice-class" name="class_id" className={field} required>
        {classes.map((klass) => (
          <option key={klass.id} value={klass.id}>
            {klass.code} — {klass.name}
          </option>
        ))}
      </select>

      <label className={`${label} mt-3`} htmlFor="notice-title">
        Title
      </label>
      <input
        id="notice-title"
        name="title"
        required
        minLength={3}
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Midterm room change"
        className={field}
      />

      <label className={`${label} mt-3`} htmlFor="notice-body">
        Notice
      </label>
      <textarea
        id="notice-body"
        name="body"
        required
        minLength={10}
        rows={6}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write what changed, when it applies, and what students should do."
        className={`${field} resize-y`}
      />

      <div className="rounded-xl border border-[#dbe3ee] bg-[#f8fafc] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
              Key points for students
            </p>
            <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#64748b]">
              AI-assisted. Read and edit every line before publishing; the
              edited text is what students see.
            </p>
          </div>
          <button
            type="button"
            onClick={summarise}
            disabled={summarising || body.trim().length < 40}
            className={quietButton}
          >
            {summarising ? "Summarising…" : "Generate summary"}
          </button>
        </div>
        <label className="sr-only" htmlFor="notice-summary">
          Key points
        </label>
        <textarea
          id="notice-summary"
          name="ai_summary"
          rows={4}
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="Optional. Generate four points, then edit them."
          className={`${field} mt-2 resize-y font-mono text-[11.5px]`}
        />
      </div>

      <label className="mt-1 flex items-center gap-2 text-[11.5px] text-[#475569]">
        <input
          type="checkbox"
          name="pinned"
          className="h-3.5 w-3.5 accent-[#1d4ed8]"
        />
        Pin to the top of the class list
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Publishing…" : "Publish"}
        </button>
        {message ? (
          <p
            role="status"
            className={`text-[11.5px] leading-snug ${
              message.ok ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}
