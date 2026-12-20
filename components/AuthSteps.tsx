/**
 * The three-layer sign-in, shown as a rail so the person always knows which
 * layer they are on: university, then role, then credentials.
 */
"use client";

import { useT } from "@/components/LocaleProvider";

const defaultSteps = ["University", "Role", "Sign in"] as const;

export function AuthSteps({
  current,
  labels,
}: {
  current: number;
  /** Faculty at ZZU also pick a school, so the rail grows a fourth step. */
  labels?: string[];
}) {
  const t = useT();
  const steps = labels ?? [...defaultSteps];
  return (
    <ol className="flex flex-wrap items-center gap-y-1.5 text-[11.5px]">
      {steps.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;

        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className="flex items-center"
          >
            <span
              className={[
                "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition",
                active
                  ? "bg-gradient-to-br from-[#1d4ed8] to-[#0b4a8f] text-white shadow-[0_8px_16px_-8px_rgba(29,78,216,0.9)] ring-4 ring-[#dbeafe]"
                  : done
                    ? "bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]"
                    : "bg-[#f1f5f9] text-[#94a3b8] ring-1 ring-[#e2e8f0]",
              ].join(" ")}
            >
              {done ? (
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  className="h-3 w-3"
                >
                  <path d="m5 12.5 4.2 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                number
              )}
            </span>
            <span
              className={[
                "ms-1.5 whitespace-nowrap tracking-[-0.01em]",
                active
                  ? "font-semibold text-[#0f172a]"
                  : done
                    ? "font-medium text-[#475569]"
                    : "text-[#94a3b8]",
              ].join(" ")}
            >
              {t(label)}
            </span>
            {number < steps.length ? (
              <span
                aria-hidden
                className={[
                  "mx-2 h-[2px] w-4 rounded-full sm:mx-2.5 sm:w-6",
                  done ? "bg-[#93c5fd]" : "bg-[#e2e8f0]",
                ].join(" ")}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
