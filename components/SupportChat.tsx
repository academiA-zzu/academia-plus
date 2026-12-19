"use client";

import { useEffect, useRef, useState } from "react";
import {
  sendSupportMessage,
  supportSnapshot,
  type SupportMessage,
} from "@/app/support/actions";

function time(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Shanghai",
  });
}

/** A small live support thread, refreshed without sending message text anywhere else. */
export function SupportChat({
  ownerId,
  initialMessages,
  initialSelfId,
  admin = false,
  cannedReplies = [],
}: {
  ownerId: string;
  initialMessages: SupportMessage[];
  initialSelfId: string;
  admin?: boolean;
  cannedReplies?: { id: string; title: string; body: string }[];
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [selfId] = useState(initialSelfId);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      const result = await supportSnapshot(ownerId);
      if (result.ok) setMessages(result.messages);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [ownerId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send() {
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    setBody("");
    const optimistic: SupportMessage = {
      id: `local-${Date.now()}`,
      sender_id: selfId,
      body: text,
      created_at: new Date().toISOString(),
      read_by_user_at: null,
      read_by_admin_at: null,
    };
    setMessages((current) => [...current, optimistic]);

    const data = new FormData();
    data.set("ownerId", ownerId);
    data.set("body", text);
    const result = await sendSupportMessage(data);
    if (result.error) {
      setError(result.error);
      setBody(text);
      setMessages((current) => current.filter((m) => m.id !== optimistic.id));
    } else {
      const latest = await supportSnapshot(ownerId);
      if (latest.ok) setMessages(latest.messages);
    }
    setBusy(false);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white">
      <div className="border-b border-[#e5e7eb] bg-[#0b1526] px-4 py-3 text-white">
        <p className="text-[13px] font-semibold">Team AcademiA+ · Live chat</p>
        <p className="mt-0.5 text-[10.5px] text-white/60">
          Replies come from the project administrator. Refreshes every 10
          seconds.
        </p>
      </div>

      <div className="max-h-[55vh] min-h-[260px] space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-[12px] text-[#64748b]">
            No messages yet. Write to Team AcademiA+ below.
          </p>
        ) : null}
        {messages.map((message) => {
          const mine = message.sender_id === selfId;
          return (
            <div
              key={message.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                  mine
                    ? "rounded-br-md bg-[#1d4ed8] text-white"
                    : "rounded-bl-md border border-[#e5e7eb] bg-[#f5f7fa] text-[#1e293b]"
                }`}
              >
                <p className="whitespace-pre-wrap">{message.body}</p>
                <p
                  className={`mt-1 text-[9.5px] ${mine ? "text-white/60" : "text-[#64748b]"}`}
                >
                  {mine ? "You" : "Team AcademiA+"} · {time(message.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className="border-t border-[#e5e7eb] p-3">
        {error ? (
          <p className="mb-2 text-[11px] text-red-600">{error}</p>
        ) : null}
        {admin && cannedReplies.length > 0 ? (
          <div className="mb-2.5">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
              Canned replies
            </p>
            <div className="flex flex-wrap gap-1.5">
              {cannedReplies.map((reply) => (
                <button
                  key={reply.id}
                  type="button"
                  onClick={() => setBody(reply.body)}
                  title={reply.body}
                  className="rounded-full border border-[#e5e7eb] bg-[#f8fafc] px-2.5 py-1 text-[10.5px] text-[#334155] transition hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                >
                  {reply.title}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Write to Team AcademiA+…"
            className="flex-1 resize-none rounded-xl border border-[#e5e7eb] px-3 py-2 text-[12.5px] outline-none focus:border-[#1d4ed8]"
          />
          <button
            type="button"
            disabled={busy || !body.trim()}
            onClick={() => void send()}
            className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12px] font-medium text-white disabled:opacity-45"
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
        <p className="mt-1.5 text-[10px] text-[#64748b]">
          Enter sends · Shift + Enter starts a new line · {body.length}/2000
        </p>
      </div>
    </div>
  );
}
