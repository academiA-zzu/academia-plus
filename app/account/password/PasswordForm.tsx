"use client";

import { useState } from "react";
import { evaluatePassword } from "@/lib/password";
import { changePassword } from "./actions";

export function PasswordForm({ email }: { email: string }) {
  const [value, setValue] = useState("");
  const { results, ok } = evaluatePassword(value);

  return (
    <form
      action={changePassword}
      className="max-w-md rounded-xl border border-slate-200 bg-white p-5"
    >
      <label className="block text-sm font-medium" htmlFor="password">
        New password
      </label>
      <p className="mt-0.5 text-xs text-slate-500">for {email}</p>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
      />

      <ul className="mt-3 space-y-1">
        {results.map((rule) => (
          <li key={rule.id} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                rule.ok
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-400"
              }`}
            >
              {rule.ok ? "✓" : "•"}
            </span>
            <span className={rule.ok ? "text-emerald-700" : "text-slate-600"}>
              {rule.label}
            </span>
          </li>
        ))}
      </ul>

      <label className="mt-4 block text-sm font-medium" htmlFor="confirm">
        Repeat the password
      </label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
      />

      <button
        type="submit"
        disabled={!ok}
        className="mt-5 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72] disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        Save new password
      </button>

      <p className="mt-3 text-xs text-slate-500">
        The policy is checked on the server as well. A button that is disabled
        in the browser proves nothing on its own.
      </p>
    </form>
  );
}
