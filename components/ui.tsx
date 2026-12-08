/**
 * Small UI primitives shared by the student, faculty and administrator areas.
 *
 * Kept in their own module so a server page can import them without pulling in
 * a shell: the shell is a client component, and importing a card from it would
 * make every card a client component too.
 *
 * The visual rules are the ones the rest of the system uses: a white surface,
 * one hairline border, one blue accent, and no shadow beyond a single step.
 * Nothing here knows about the database or the language — the caller passes the
 * already-translated text.
 */
import type { ReactNode } from "react";

export function Card({
  title,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#e5e7eb] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] ${className}`}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-[#1e293b]">{title}</h2>
          {action}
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
    neutral: "border-[#e5e7eb] bg-[#f5f7fa] text-[#64748b]",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    bad: "border-red-200 bg-red-50 text-red-700",
    info: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${tones[tone]}`}
    >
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
    <div className="rounded-lg border border-dashed border-[#d5dae1] bg-[#f8fafc] px-5 py-8 text-center">
      <p className="text-[13px] font-medium text-[#334155]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-[#64748b]">
        {children}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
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

  return (
    <div className="rounded-xl border border-[#e5e7eb] bg-white px-4 py-3.5">
      <p className="text-[11px] font-medium text-[#64748b]">{label}</p>
      <p
        className={`tabular mt-1 text-[22px] font-semibold leading-none tracking-tight ${colours[tone]}`}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-[10.5px] leading-snug text-[#64748b]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Shared form field styling for every staff form. */
export const field =
  "mt-1 w-full rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[12.5px] text-[#1e293b] outline-none transition placeholder:text-[#64748b] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10 disabled:bg-[#f8fafc] disabled:text-[#64748b]";

/** The same field, one step smaller, for a control inside a table row. */
export const compactField =
  "w-full rounded-lg border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[11.5px] text-[#1e293b] outline-none transition placeholder:text-[#64748b] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10 disabled:bg-[#f8fafc] disabled:text-[#64748b]";

export const label =
  "block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]";

export const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:bg-[#94a3b8]";

export const quietButton =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] px-3.5 py-2 text-[12px] font-medium text-[#475569] transition hover:bg-[#f5f7fa] disabled:cursor-not-allowed disabled:text-[#64748b]";

/** One row of the small "key · value" lists used on detail screens. */
export function DataRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f1f5f9] py-2 last:border-0">
      <span className="text-[11.5px] text-[#64748b]">{label}</span>
      <span className="text-right text-[12px] font-medium text-[#1e293b]">
        {children}
      </span>
    </div>
  );
}
