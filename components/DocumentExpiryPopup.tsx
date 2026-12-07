"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/components/LocaleProvider";

export type ExpiryNotice = {
  id: string;
  kind: string;
  number: string | null;
  expires: string;
  days: number;
};

/**
 * The one-month document warning, shown once a day.
 *
 * It is a real modal because an expired residence permit ends a student's stay,
 * not a dismissible footnote — but dismissing it is remembered for the day, so
 * it never blocks work repeatedly.
 */
export function DocumentExpiryPopup({ items }: { items: ExpiryNotice[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (items.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (window.localStorage.getItem("academia_document_popup") === today) {
        return;
      }
    } catch {
      // Private browsing can refuse storage: the popup still works in memory.
    }
    setOpen(true);
  }, [items.length]);

  function dismiss() {
    setOpen(false);
    try {
      window.localStorage.setItem(
        "academia_document_popup",
        new Date().toISOString().slice(0, 10),
      );
    } catch {
      // Nothing to persist; the popup simply appears again next load.
    }
  }

  if (!open || items.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Document expiry warning"
      className="fixed inset-0 z-[1500] flex items-center justify-center bg-[#0f172a]/45 p-4"
    >
      <div className="motion-panel w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-[0_30px_70px_-30px_rgba(8,38,66,0.6)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#b45309]">
              {t("Action needed")}
            </p>
            <h2 className="mt-1.5 text-[18px] font-semibold text-[#0f172a]">
              {items.length === 1
                ? t("One document expires within a month")
                : t("{n} documents expire within a month", { n: items.length })}
            </h2>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close warning"
            className="rounded-md px-2 py-1 text-[16px] leading-none text-[#64748b] hover:bg-[#f1f5f9]"
          >
            ×
          </button>
        </div>

        <ul className="mt-4 space-y-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-[#fde68a] bg-[#fffbeb] px-3.5 py-3"
            >
              <p className="text-[13px] font-semibold text-[#78350f]">
                {item.kind}
                {item.number ? ` · ${item.number}` : ""}
              </p>
              <p className="mt-0.5 text-[12px] text-[#92400e]">
                {t("Expires {date} — {n} days left", {
                  date: item.expires,
                  n: item.days,
                })}
              </p>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-[12px] leading-relaxed text-[#475569]">
          {t(
            "Your teacher has been told as well, so they can help you renew it in time. Upload the renewed document from your profile once you have it.",
          )}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={dismiss}
            className="rounded-lg border border-[#e5e7eb] px-3.5 py-2 text-[12px] font-medium text-[#475569] hover:bg-[#f8fafc]"
          >
            {t("Remind me tomorrow")}
          </button>
          <Link
            href="/student/profile"
            className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#1e40af]"
          >
            {t("Open my documents")}
          </Link>
        </div>
      </div>
    </div>
  );
}
