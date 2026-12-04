"use client";

import { useState } from "react";
import { askEma } from "./actions";

export function EmaChat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<{ q: string; a: string }[]>([]);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <div className="space-y-3">
        {messages.map((m, i) => (
          <div key={i} className="rounded-lg bg-slate-50 p-3">
            <p className="text-sm font-medium">{m.q}</p>
            <p className="mt-1 text-sm text-slate-700">{m.a}</p>
          </div>
        ))}
      </div>

      <form
        className="mt-4 flex gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!question.trim() || busy) return;
          setBusy(true);
          const q = question.trim();
          const a = await askEma(q);
          setMessages((prev) => [...prev, { q, a }]);
          setQuestion("");
          setBusy(false);
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask: what is my attendance?"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[#0b4a8f] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? "…" : "Ask"}
        </button>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        Answers come from your own record. If EMA cannot verify something, it
        says so instead of inventing an answer.
      </p>
    </div>
  );
}
