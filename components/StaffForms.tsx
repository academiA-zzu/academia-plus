"use client";

import { useActionState, type ReactNode } from "react";
import { primaryButton, quietButton } from "@/components/ui";

type ActionResult = { ok: boolean; message: string } | null;

/**
 * A form whose submit button is wired to a server action and which reports the
 * result in place.
 *
 * The server actions were written to take only FormData, because that is what a
 * plain <form action> needs. `useActionState` wants (previous, FormData), so the
 * wrapper below adapts one to the other without changing the actions.
 */
export function ActionForm({
  action,
  children,
  label,
  pendingLabel,
  variant = "primary",
  className = "",
  hidden,
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; message: string }>;
  children: ReactNode;
  label: string;
  pendingLabel?: string;
  variant?: "primary" | "quiet";
  className?: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    async (_previous, formData) => action(formData),
    null,
  );

  return (
    <form action={formAction} className={className}>
      {hidden
        ? Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))
        : null}
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={variant === "primary" ? primaryButton : quietButton}
        >
          {pending ? (pendingLabel ?? "Working…") : label}
        </button>
        {state ? (
          <p
            role="status"
            className={`text-[11.5px] leading-snug ${
              state.ok ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/**
 * A one-button action for a table row: remove a student, pin a notice, approve
 * a request. The row's identifiers travel as hidden fields, so the action has
 * everything it needs without a second round trip.
 */
export function ActionButton({
  action,
  label,
  pendingLabel,
  hidden,
  tone = "quiet",
  confirm,
  className = "",
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; message: string }>;
  label: string;
  pendingLabel?: string;
  hidden: Record<string, string>;
  tone?: "quiet" | "primary" | "danger";
  confirm?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    async (_previous, formData) => action(formData),
    null,
  );

  const styles =
    tone === "primary"
      ? primaryButton
      : tone === "danger"
        ? "inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11.5px] font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:text-red-300"
        : "inline-flex items-center justify-center gap-1 rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[11.5px] font-medium text-[#475569] transition hover:bg-[#f5f7fa] disabled:cursor-not-allowed disabled:text-[#94a3b8]";

  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button type="submit" disabled={pending} className={styles}>
        {pending ? (pendingLabel ?? "Working…") : label}
      </button>
      {state && !state.ok ? (
        <span className="mt-1 block text-[10.5px] text-red-700">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
