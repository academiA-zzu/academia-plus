"use client";

import { useEffect, useRef, useState } from "react";
import { locales, localeMeta, type Locale } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";

/**
 * A language menu, not a row of flags: flags do not map to languages and
 * native names are what a reader recognises. Works on the navy spine and on
 * white paper.
 */
export function LanguageSwitcher({
  tone = "light",
  align = "right",
}: {
  tone?: "light" | "dark";
  align?: "left" | "right";
}) {
  const { locale, setLocale } = useLocale();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const onDark = tone === "dark";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${locale.toUpperCase()} — Language`}
        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition ${
          onDark
            ? "border-white/20 text-white/75 hover:bg-white/10 hover:text-white"
            : "border-[#e2e8f0] text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]"
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-3.5 w-3.5"
        >
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5S14.4 18.2 12 20.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5Z" />
        </svg>
        <span className="tabular font-medium uppercase tracking-wider">
          {locale}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" />
        </svg>
      </button>

      {open ? (
        <ul
          role="listbox"
          className={`absolute z-[1200] mt-2 w-40 overflow-hidden rounded-xl border border-[#e5e7eb] bg-white py-1 shadow-[0_24px_50px_-24px_rgba(20,37,61,0.5)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {locales.map((code: Locale) => {
            const meta = localeMeta[code];
            const active = code === locale;
            return (
              <li key={code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  dir={meta.dir}
                  onClick={() => {
                    setLocale(code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] transition ${
                    active
                      ? "bg-[#f1f5f9] font-medium text-[#0f172a]"
                      : "text-[#475569] hover:bg-[#f8fafc]"
                  }`}
                >
                  <span className="flex flex-col">
                    <span>{meta.native}</span>
                    <span className="text-[9.5px] text-[#64748b]">
                      {meta.label}
                    </span>
                  </span>
                  {active ? (
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-3.5 w-3.5 text-[#1d4ed8]"
                    >
                      <path d="m5 12 4.5 4.5L19 7" strokeLinecap="round" />
                    </svg>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
