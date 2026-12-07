"use client";

import { useEffect, useRef, useState } from "react";
import { askEma } from "./actions";
import { useT } from "@/components/LocaleProvider";

type Message = {
  id: string;
  role: "user" | "ema";
  text: string;
};

const suggestions = [
  { text: "What is my attendance?", hint: "Your exact percentage" },
  { text: "When is my next class?", hint: "Today's room and time" },
  { text: "What is the next holiday?", hint: "From the official calendar" },
  { text: "How do I download my certificate?", hint: "Step by step" },
];

function uid() {
  return Math.random().toString(36).slice(2);
}

/** Small inline renderer: **bold**, /page links, https links, and bullets. */
function Inline({ text }: { text: string }) {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|https?:\/\/[^\s)]+|\/[a-zA-Z0-9\-/]+)/g,
  );
  return (
    <>
      {tokens.map((token, index) => {
        if (!token) return null;
        if (token.startsWith("**") && token.endsWith("**")) {
          return (
            <strong key={index} className="font-semibold text-[#22334a]">
              {token.slice(2, -2)}
            </strong>
          );
        }
        if (
          token.startsWith("/") ||
          token.startsWith("http://") ||
          token.startsWith("https://")
        ) {
          return (
            <a
              key={index}
              href={token}
              className="font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2 hover:decoration-[#1d4ed8]"
            >
              {token}
            </a>
          );
        }
        return <span key={index}>{token}</span>;
      })}
    </>
  );
}

function Answer({ text }: { text: string }) {
  const lines = text.split(/\n+/).filter((line) => line.trim() !== "");
  return (
    <div className="space-y-1.5">
      {lines.map((line, index) => {
        const bullet = line.trimStart().startsWith("- ");
        return (
          <p
            key={index}
            className={`text-[13px] leading-relaxed text-[#4b5868] ${
              bullet ? "flex gap-2" : ""
            }`}
          >
            {bullet ? (
              <span
                aria-hidden
                className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#b45309]"
              />
            ) : null}
            <span>
              <Inline text={bullet ? line.trimStart().slice(2) : line} />
            </span>
          </p>
        );
      })}
    </div>
  );
}

function Avatar({ size = 32 }: { size?: number }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center rounded-full bg-[#0b1526] text-[#bfdbfe]"
      style={{ width: size, height: size }}
    >
      <span className="display text-[13px] font-semibold leading-none">E</span>
      <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border-2 border-[#ffffff] bg-emerald-500" />
    </span>
  );
}

export function EmaChat({ name }: { name: string }) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const firstName = name.split(/\s+/)[0];

  // Keep the conversation for this tab only. Nothing is stored on the server.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("ema-chat");
      if (saved) setMessages(JSON.parse(saved) as Message[]);
    } catch {
      // A blocked storage API is not worth reporting to the student.
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem("ema-chat", JSON.stringify(messages));
    } catch {
      // Ignore quota or privacy-mode errors.
    }
    scroller.current?.scrollTo({
      top: scroller.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, busy]);

  async function send(value?: string) {
    const text = (value ?? question).trim();
    if (!text || busy) return;

    setMessages((prev) => [...prev, { id: uid(), role: "user", text }]);
    setQuestion("");
    setBusy(true);

    try {
      const answer = await askEma(text);
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "ema", text: answer },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "ema",
          text: t(
            "I could not reach the campus record just now. Please try again in a moment, or check the Attendance and Routine pages directly.",
          ),
        },
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  const empty = messages.length === 0;

  return (
    <div className="flex h-[calc(100dvh-260px)] min-h-[520px] flex-col overflow-hidden rounded-[18px] border border-[#e5e7eb] bg-[#ffffff] shadow-[0_1px_2px_rgba(20,37,61,0.04),0_24px_48px_-40px_rgba(20,37,61,0.5)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#e9edf1] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <Avatar size={38} />
          <div>
            <p className="display text-[15px] font-semibold leading-tight text-[#0f172a]">
              {t("EMA")}
            </p>
            <p className="text-[10.5px] text-[#64748b]">
              {t("Campus assistant · answers from your own record")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-[#d8e4d8] bg-[#f2f8f2] px-2 py-1 text-[9.5px] font-medium uppercase tracking-[0.1em] text-emerald-700 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {t("Grounded")}
          </span>
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[10.5px] text-[#64748b] transition hover:bg-[#f8fafc]"
            >
              {t("New chat")}
            </button>
          ) : null}
        </div>
      </div>

      {/* Conversation */}
      <div
        ref={scroller}
        className="chat-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-6"
        aria-live="polite"
      >
        {empty ? (
          <div className="mx-auto flex max-w-lg flex-col items-center pt-4 text-center sm:pt-8">
            <div className="relative">
              <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-[#1d4ed8]/10 blur-xl"
              />
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#0b1526] text-[#bfdbfe] shadow-lg">
                <span className="display text-[22px] font-semibold">E</span>
              </span>
            </div>
            <p className="display mt-4 text-[19px] font-semibold text-[#0f172a]">
              {t("Good to see you, {name}.", { name: firstName })}
            </p>
            <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-[#64748b]">
              {t(
                "Ask about your attendance, today's classes, the university calendar, quizzes, leave or your course plan.",
              )}
            </p>

            <div className="mt-5 grid w-full gap-2 sm:grid-cols-2">
              {suggestions.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => send(item.text)}
                  className="group rounded-xl border border-[#e5e7eb] bg-[#fdfcf8] px-3.5 py-2.5 text-left transition hover:border-[#cbd5e1] hover:bg-white hover:shadow-[0_10px_24px_-22px_rgba(20,37,61,0.5)]"
                >
                  <span className="block text-[12px] font-medium text-[#1e293b]">
                    {t(item.text)}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-[#64748b]">
                    {t(item.hint)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="bubble-in flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#1d4ed8] px-4 py-2.5 text-[13px] leading-relaxed text-white shadow-sm">
                    {message.text}
                  </div>
                </div>
              ) : (
                <div key={message.id} className="bubble-in flex gap-2.5">
                  <Avatar size={28} />
                  <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-[#e8ebef] bg-white px-4 py-3 shadow-[0_6px_18px_-16px_rgba(20,37,61,0.5)]">
                    <Answer text={message.text} />
                  </div>
                </div>
              ),
            )}

            {busy ? (
              <div className="flex gap-2.5">
                <Avatar size={28} />
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-[#e8ebef] bg-white px-4 py-3.5">
                  <span className="ema-dot h-1.5 w-1.5 rounded-full bg-[#1d4ed8]" />
                  <span
                    className="ema-dot h-1.5 w-1.5 rounded-full bg-[#1d4ed8]"
                    style={{ animationDelay: "0.15s" }}
                  />
                  <span
                    className="ema-dot h-1.5 w-1.5 rounded-full bg-[#1d4ed8]"
                    style={{ animationDelay: "0.3s" }}
                  />
                  <span className="ml-1.5 text-[10.5px] text-[#64748b]">
                    {t("reading your record")}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-[#e9edf1] bg-[#fdfcf8] px-4 py-3 sm:px-5">
        <form
          className="mx-auto flex max-w-2xl items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder={t("Ask EMA about your record…")}
              aria-label="Ask EMA"
              className="max-h-32 w-full resize-none rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5 pr-12 text-[13px] text-[#1e293b] outline-none transition placeholder:text-[#b3ab9a] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
            />
            <span className="pointer-events-none absolute bottom-2 right-3 text-[9px] uppercase tracking-wider text-[#c0b69f]">
              ⏎
            </span>
          </div>
          <button
            type="submit"
            disabled={busy || !question.trim()}
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white transition hover:bg-[#1e40af] disabled:opacity-35"
            aria-label={t("Send question")}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M4 12l16-8-6 16-2.5-6.5L4 12Z" />
            </svg>
          </button>
        </form>
        <p className="mx-auto mt-2 max-w-2xl text-[9.5px] leading-relaxed text-[#64748b]">
          {t(
            "EMA reads your record and the official university calendar. It can be wrong about wording, so confirm deadlines in Notices. Enter sends, Shift+Enter adds a line.",
          )}
        </p>
      </div>
    </div>
  );
}
