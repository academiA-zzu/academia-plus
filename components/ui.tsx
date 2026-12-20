/**
 * Small UI primitives shared by the student, faculty and administrator areas.
 *
 * Kept in their own module so a server page can import them without pulling in
 * a shell: the shell is a client component, and importing a card from it would
 * make every card a client component too.
 *
 * The visual rules are the ones the rest of the system uses: a white surface,
 * one hairline border, one blue accent, and soft depth instead of decoration.
 * Nothing here knows about the database or the language — the caller passes the
 * already-translated text.
 */
import type { ReactNode } from "react";

export function Card({
  title,
  action,
  icon,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: string;
  action?: ReactNode;
  /** Optional leading icon; when omitted the blue accent bar marks the title. */
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#e3e8f1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-28px_rgba(15,23,42,0.3)] transition-shadow duration-200 hover:shadow-[0_1px_2px_rgba(15,23,42,0.05),0_18px_42px_-28px_rgba(15,23,42,0.32)] ${className}`}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#0f172a]">
            {icon ? (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8]">
                {icon}
              </span>
            ) : (
              <span
                aria-hidden
                className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#1d4ed8]/80"
              />
            )}
            <span className="truncate">{title}</span>
          </h2>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "good" | "warn" | "bad" | "info";
  children: ReactNode;
}) {
  const tones = {
    neutral: "border-[#e2e8f0] bg-[#f8fafc] text-[#475569]",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    bad: "border-red-200 bg-red-50 text-red-700",
    info: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[10.5px] font-semibold leading-none tracking-[0.01em] ${tones[tone]}`}
    >
      <span
        aria-hidden
        className="h-1.5 w-1.5 rounded-full bg-current opacity-70"
      />
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d7e2f0] bg-[linear-gradient(180deg,#fcfdff_0%,#f4f8fd_100%)] px-5 py-9 text-center">
      <span
        aria-hidden
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#dbeafe] bg-white text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_22px_-18px_rgba(29,78,216,0.55)]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-5 w-5"
        >
          <path
            d="M4 13.5V7.8A1.8 1.8 0 0 1 5.8 6h12.4A1.8 1.8 0 0 1 20 7.8v5.7M4 13.5l2.1 4.2a1.8 1.8 0 0 0 1.6 1h8.6a1.8 1.8 0 0 0 1.6-1l2.1-4.2M4 13.5h4.4l1 1.8h5.2l1-1.8H20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <p className="mt-3 text-[13px] font-semibold text-[#1e293b]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-[#64748b]">
        {children}
      </p>
      {action ? <div className="mt-3.5">{action}</div> : null}
    </div>
  );
}

/** A single number with a label: the strip at the top of a staff screen. */
export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "info" | "good" | "warn" | "bad";
}) {
  const colours = {
    neutral: "text-[#0f172a]",
    info: "text-[#1d4ed8]",
    good: "text-emerald-700",
    warn: "text-[#92400e]",
    bad: "text-red-700",
  } as const;
  const accents = {
    neutral: "bg-[#cbd5e1]",
    info: "bg-[#3b82f6]",
    good: "bg-emerald-500",
    warn: "bg-amber-500",
    bad: "bg-red-500",
  } as const;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white py-4 pl-5 pr-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-26px_rgba(15,23,42,0.3)] transition duration-200 hover:-translate-y-0.5 hover:border-[#d4dce8] hover:shadow-[0_1px_2px_rgba(15,23,42,0.05),0_18px_34px_-24px_rgba(15,23,42,0.28)]">
      <span
        aria-hidden
        className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${accents[tone]}`}
      />
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#64748b]">
        {label}
      </p>
      <p
        className={`tabular display mt-2 text-[26px] font-semibold leading-none tracking-[-0.025em] ${colours[tone]}`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-2 text-[11px] leading-snug text-[#64748b]">{hint}</p>
      ) : null}
    </div>
  );
}

/** Shared form field styling for every staff form. */
export const field =
  "mt-1 min-h-[40px] w-full rounded-xl border border-[#dfe6f0] bg-white px-3.5 py-2.5 text-[12.5px] text-[#1e293b] outline-none transition duration-150 placeholder:text-[#94a3b8] hover:border-[#cbd6e5] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10 disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:text-[#64748b]";

/** The same field, one step smaller, for a control inside a table row. */
export const compactField =
  "min-h-[34px] w-full rounded-lg border border-[#dfe6f0] bg-white px-2.5 py-1.5 text-[11.5px] text-[#1e293b] outline-none transition duration-150 placeholder:text-[#94a3b8] hover:border-[#cbd6e5] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10 disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:text-[#64748b]";

export const label =
  "block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748b]";

export const primaryButton =
  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_6px_16px_-10px_rgba(29,78,216,0.85)] transition duration-150 hover:-translate-y-px hover:bg-[#1a44c2] active:translate-y-0 disabled:pointer-events-none disabled:bg-[#94a3b8] disabled:shadow-none";

export const quietButton =
  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#dfe6f0] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-150 hover:border-[#cbd6e5] hover:bg-[#f8fafc] hover:text-[#1e293b] active:translate-y-px disabled:pointer-events-none disabled:text-[#94a3b8]";

/** One row of the small "key · value" lists used on detail screens. */
export function DataRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f1f5f9] px-0.5 py-2.5 last:border-0">
      <span className="text-[11.5px] text-[#64748b]">{label}</span>
      <span className="text-right text-[12px] font-medium text-[#1e293b]">
        {children}
      </span>
    </div>
  );
}
