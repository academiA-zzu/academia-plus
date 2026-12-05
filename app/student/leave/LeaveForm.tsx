"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitLeave } from "./actions";
import { useT } from "@/components/LocaleProvider";

const field =
  "mt-1 w-full rounded-lg border border-[#ddd7c9] bg-white px-3 py-2 text-[12.5px] text-[#26364c] outline-none transition focus:border-[#0b3f73] focus:ring-4 focus:ring-[#0b3f73]/10";

export function LeaveForm({
  classes,
}: {
  classes: { id: string; code: string; name: string }[];
}) {
  const router = useRouter();
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <form
      action={async (formData) => {
        setBusy(true);
        setError(null);
        try {
          await submitLeave(formData);
          router.refresh();
        } catch (e) {
          setError(e instanceof Error ? e.message : t("Could not submit."));
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
          {t("From")}
          <input type="date" name="from" required className={field} />
        </label>
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
          {t("To")}
          <input type="date" name="to" required className={field} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
          {t("Type")}
          <select name="type" className={field}>
            <option value="medical">{t("Medical")}</option>
            <option value="personal">{t("Personal")}</option>
            <option value="official">{t("Official")}</option>
            <option value="other">{t("Other")}</option>
          </select>
        </label>
        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
          {t("Class (optional)")}
          <select name="class_id" className={field}>
            <option value="">{t("All classes")}</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
        {t("Reason")}
        <textarea name="reason" required rows={3} className={field} />
      </label>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a8172]">
          {t("Evidence (PDF only, max 10 MB)")}
        </p>
        <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#d9d3c5] bg-[#faf8f3] px-3 py-3 transition hover:border-[#b0842c] hover:bg-[#f6f2e8]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0b3f73] shadow-sm">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-4 w-4"
            >
              <path
                d="M12 16V4m0 0L8 8m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium text-[#3d4a5c]">
              {fileName ?? t("Choose a PDF")}
            </span>
            <span className="block text-[10.5px] text-[#9a9181]">
              {t("Signed form, medical note or official letter")}
            </span>
          </span>
          <input
            type="file"
            name="document"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) =>
              setFileName(event.target.files?.[0]?.name ?? null)
            }
          />
        </label>
      </div>

      <p className="text-[11px] leading-relaxed text-[#8a8172]">
        {t("Need the blank form?")}{" "}
        <a
          href="/forms/leave-request.pdf"
          download
          className="font-medium text-[#0b3f73] underline decoration-[#c9d8e8] underline-offset-2"
        >
          {t("Download the leave request PDF")}
        </a>
        {t(", fill it, then upload the signed copy here.")}
      </p>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-[#0b3f73] px-4 py-2.5 text-[12.5px] font-medium text-white transition hover:bg-[#082f57] disabled:opacity-45"
      >
        {busy ? t("Submitting…") : t("Submit leave request")}
      </button>
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
          {error}
        </p>
      ) : null}
    </form>
  );
}
