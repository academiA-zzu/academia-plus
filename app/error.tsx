"use client";

import { useEffect } from "react";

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
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page could not be loaded. Your data has not been changed. Try
          again, and if it keeps happening send the reference below to the
          administrator.
        </p>

        {error.digest ? (
          <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[#0b4a8f] px-3 py-1.5 text-xs font-medium text-white"
          >
            Try again
          </button>
          <a href="/" className="text-xs underline text-slate-600">
            Back to start
          </a>
        </div>
      </div>
    </main>
  );
}
