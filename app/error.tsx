"use client";

import { useEffect } from "react";
import { useT } from "@/components/LocaleProvider";

/**
 * Error boundary for the whole app. Shows a sentence a person can act on, plus
 * the digest the server logged — never a stack trace.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="app-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-[#e3e8f1] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_54px_-34px_rgba(15,23,42,0.4)] sm:p-7">
        <div className="flex items-center gap-2.5">
          <span
            dir="ltr"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(29,78,216,0.9)]"
          >
            A+
          </span>
          <span className="text-[14px] font-semibold tracking-tight text-[#0f172a]">
            AcademiA+
          </span>
        </div>

        <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-600">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-5 w-5"
          >
            <path
              d="M12 8v4.5m0 3.5h.01M10.3 4.6 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h1 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          {t("Something went wrong")}
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#5b6b82]">
          {t(
            "The page could not be loaded. Your data has not been changed. Try again, and if it keeps happening send the reference below to the administrator.",
          )}
        </p>

        {error.digest ? (
          <p className="mt-4 rounded-xl border border-[#e3e8f1] bg-[#f8fafc] px-3.5 py-2.5 font-mono text-[11.5px] text-[#475569]">
            {t("Reference:")} {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_6px_16px_-10px_rgba(29,78,216,0.85)] transition hover:-translate-y-px hover:bg-[#1a44c2]"
          >
            {t("Try again")}
          </button>
          <a
            href="/"
            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#dfe6f0] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#475569] transition hover:bg-[#f8fafc]"
          >
            {t("Back to start")}
          </a>
        </div>
      </div>
    </main>
  );
}
