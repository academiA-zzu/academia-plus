"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { evaluatePassword } from "@/lib/password";
import { updatePassword } from "./actions";

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, start] = useTransition();
  const timer = useRef<number | null>(null);
  const rules = evaluatePassword(password).results;

  function reveal() {
    setShow(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShow(false), 3000);
  }

  return (
    <form
      className="mt-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        start(async () => setMessage(await updatePassword(data)));
      }}
    >
      <label htmlFor="new-password" className="text-[12px] font-medium">
        New password
      </label>
      <div className="relative mt-1.5">
        <input
          id="new-password"
          name="password"
          type={show ? "text" : "password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          autoComplete="new-password"
          className="w-full rounded-lg border border-slate-300 py-2.5 pl-3 pr-16 text-[13px] outline-none focus:border-[#1d4ed8]"
        />
        <button
          type="button"
          onClick={reveal}
          className="absolute inset-y-0 right-1 my-auto h-7 rounded-md px-2 text-[11px] font-medium text-[#1d4ed8]"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <label
        htmlFor="confirm-password"
        className="mt-4 block text-[12px] font-medium"
      >
        Repeat new password
      </label>
      <input
        id="confirm-password"
        name="confirmation"
        type="password"
        required
        autoComplete="new-password"
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-[13px] outline-none focus:border-[#1d4ed8]"
      />

      <ul className="mt-3 space-y-1">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={`text-[11px] ${rule.ok ? "text-[#15803d]" : "text-[#64748b]"}`}
          >
            {rule.ok ? "✓" : "○"} {rule.label}
          </li>
        ))}
      </ul>

      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-lg bg-[#1d4ed8] px-4 py-2.5 text-[13px] font-medium text-white disabled:opacity-60"
      >
        {pending ? "Saving…" : "Change password"}
      </button>
      {message.error ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700"
        >
          {message.error}
        </p>
      ) : null}
      {message.ok ? (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
          <p>{message.ok}</p>
          <Link
            href="/signin"
            className="mt-2 inline-block font-medium underline"
          >
            Sign in / Log in
          </Link>
        </div>
      ) : null}
    </form>
  );
}
