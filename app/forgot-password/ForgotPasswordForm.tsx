"use client";

import { useState, useTransition } from "react";
import { requestPasswordReset } from "./actions";

export function ForgotPasswordForm() {
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [pending, start] = useTransition();

  return (
    <form
      className="mt-5"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        start(async () => setMessage(await requestPasswordReset(data)));
      }}
    >
      <label
        htmlFor="reset-email"
        className="text-[12px] font-medium text-[#0f172a]"
      >
        Registered email
      </label>
      <input
        id="reset-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@zzu.edu.cn"
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-[13px] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
      />
      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-lg bg-[#1d4ed8] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e40af] disabled:opacity-60"
      >
        {pending ? "Sending…" : "Email me a reset link"}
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
        <p
          role="status"
          className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] leading-relaxed text-emerald-800"
        >
          {message.ok}
        </p>
      ) : null}
    </form>
  );
}
