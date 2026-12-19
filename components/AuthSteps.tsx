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
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {steps.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const active = number === current;

        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={[
                "flex h-6 w-6 items-center justify-center rounded-full text-[10.5px] font-semibold transition",
                active
                  ? "bg-[#1d4ed8] text-white shadow-[0_4px_10px_-4px_rgba(29,78,216,0.75)] ring-4 ring-[#1d4ed8]/10"
                  : done
                    ? "bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]"
                    : "bg-[#f1f5f9] text-[#94a3b8]",
              ].join(" ")}
            >
              {done ? "✓" : number}
            </span>
            <span
              className={
                active
                  ? "font-semibold text-[#0f172a]"
                  : done
                    ? "text-[#475569]"
                    : "text-[#94a3b8]"
              }
            >
              {t(label)}
            </span>
            {number < steps.length ? (
              <span aria-hidden className="px-1 text-[#cbd5e1]">
                /
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
