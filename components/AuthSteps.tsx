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
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold",
                active
                  ? "bg-[#0b4a8f] text-white"
                  : done
                    ? "bg-[#0b4a8f]/10 text-[#0b4a8f]"
                    : "bg-slate-100 text-slate-400",
              ].join(" ")}
            >
              {done ? "✓" : number}
            </span>
            <span
              className={
                active
                  ? "font-medium text-slate-900"
                  : done
                    ? "text-slate-600"
                    : "text-slate-400"
              }
            >
              {t(label)}
            </span>
            {number < steps.length ? (
              <span aria-hidden className="px-1 text-slate-300">
                /
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
