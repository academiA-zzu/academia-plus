"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markRead, sendMessage } from "@/lib/messaging-actions";
import { clockTime, dayKey, dayLabel, type ChatMessage } from "@/lib/messaging";
import { primaryButton } from "@/components/ui";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "A+"
  );
}

/**
 * The conversation itself: a timeline, then a box to add to it.
 *
 * It reads like a feed — avatar, name, handle, time, text, one hairline
 * between posts — because a thread between two people is just a very short
 * feed. Sending is optimistic: the text appears at once and is replaced by the
 * stored row when the server answers.
 */
export function MessageThread({
  me,
  myName,
  otherId,
  otherName,
  otherHandle,
  classId,
  classCode,
  messages,
  unread,
}: {
  me: string;
  myName: string;
  otherId: string;
  otherName: string;
  otherHandle: string;
  classId: string;
  classCode: string;
  messages: ChatMessage[];
  unread: number;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [extra, setExtra] = useState<ChatMessage[]>([]);
  const [pending, startTransition] = useTransition();
  const bottom = useRef<HTMLDivElement>(null);

  /* The server's list is the truth: drop the optimistic rows when it arrives. */
  useEffect(() => {
    setExtra([]);
  }, [messages.length, otherId]);

  /* Open the thread at the newest message. */
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, extra.length, otherId]);

  /* Reading is a write, so it happens once per open thread, not in the render. */
  useEffect(() => {
    if (unread <= 0) return;
    const form = new FormData();
    form.set("class_id", classId);
    form.set("with", otherId);
    void markRead(form).then(() => router.refresh());
  }, [unread, classId, otherId, router]);

  /* A reply can arrive while the page sits open. */
  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), 20000);
    return () => window.clearInterval(timer);
  }, [router]);

  const rows = useMemo(() => [...messages, ...extra], [messages, extra]);

  async function send() {
    const text = draft.trim();
    if (!text || pending) return;

    const form = new FormData();
    form.set("body", text);
    form.set("class_id", classId);
    form.set("with", otherId);

    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      sender_id: me,
      body: text,
      created_at: new Date().toISOString(),
      read_by_student_at: null,
      read_by_faculty_at: null,
    };

    setDraft("");
    setError(null);
    setExtra((current) => [...current, optimistic]);

    const result = await sendMessage(form);
    if (!result.ok) {
      setExtra((current) => current.filter((row) => row.id !== optimistic.id));
      setDraft(text);
      setError(result.message);
      return;
    }
    startTransition(() => router.refresh());
  }

  let lastDay = "";

  return (
    <div>
      <div className="border-b border-[#eef0f3] pb-3">
        <p className="text-[13px] font-semibold text-[#1e293b]">{otherName}</p>
        <p className="text-[11px] text-[#64748b]">
          {otherHandle} · {classCode}
        </p>
      </div>

      <div className="max-h-[52vh] min-h-[220px] overflow-y-auto pr-1">
        {rows.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[13px] font-medium text-[#334155]">
              No messages yet
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-[#64748b]">
              Say hello, ask about a deadline, or flag something you are stuck
              on. Only you and {otherName} can read this thread.
            </p>
          </div>
        ) : (
          rows.map((message) => {
            const day = dayKey(message.created_at);
            const divider = day !== lastDay;
            lastDay = day;
            const mine = message.sender_id === me;
            const name = mine ? myName : otherName;
            const handle = mine ? "you" : otherHandle;
            const seen = mine
              ? Boolean(
                  message.read_by_faculty_at ?? message.read_by_student_at,
                )
              : false;

            return (
              <div key={message.id}>
                {divider ? (
                  <div className="my-3 flex items-center gap-3">
                    <span className="h-px flex-1 bg-[#eef0f3]" />
                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#64748b]">
                      {dayLabel(message.created_at)}
                    </span>
                    <span className="h-px flex-1 bg-[#eef0f3]" />
                  </div>
                ) : null}

                <article className="flex gap-3 border-b border-[#f1f5f9] py-3.5 last:border-0">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      mine
                        ? "bg-[#eff6ff] text-[#1d4ed8]"
                        : "bg-[#f1f5f9] text-[#475569]"
                    }`}
                  >
                    {initials(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-1.5">
                      <span className="text-[12.5px] font-semibold text-[#1e293b]">
                        {name}
                      </span>
                      <span className="text-[11px] text-[#64748b]">
                        {handle}
                      </span>
                      <span className="text-[11px] text-[#cbd5e1]">·</span>
                      <time className="tabular text-[11px] text-[#64748b]">
                        {clockTime(message.created_at)}
                      </time>
                      {seen ? (
                        <span className="text-[10.5px] text-[#1d4ed8]">
                          · Seen
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#334155]">
                      {message.body}
                    </p>
                  </div>
                </article>
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="mt-3 border-t border-[#eef0f3] pt-3"
      >
        <label className="sr-only" htmlFor={`message-${otherId}`}>
          Message {otherName}
        </label>
        <textarea
          id={`message-${otherId}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder={`Message ${otherName}…`}
          className="w-full resize-y rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] leading-relaxed text-[#1e293b] outline-none transition placeholder:text-[#64748b] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] text-[#64748b]">
            Enter sends · Shift + Enter starts a new line · {draft.length}/2000
          </p>
          <button
            type="submit"
            disabled={pending || draft.trim().length === 0}
            className={primaryButton}
          >
            {pending ? "Sending…" : "Send"}
          </button>
        </div>
        {error ? (
          <p className="mt-2 text-[11.5px] text-red-700">{error}</p>
        ) : null}
      </form>
    </div>
  );
}
