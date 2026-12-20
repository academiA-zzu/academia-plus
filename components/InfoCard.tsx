"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Instructions live behind an ⓘ, not in a paragraph on the page.
 *
 * The feature itself stays visible; the explanation appears only when someone
 * asks for it, and closes on Escape or a click elsewhere. Keeps the screens
 * short without hiding help from the person who needs it.
 */
export function InfoCard({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className={`relative ${className}`}>
      <div
        className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
          open
            ? "border-[#bfdbfe] bg-[#f5f9ff]"
            : "border-[#e3e8f1] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#1d4ed8]/80"
          />
          <span className="truncate text-[12.5px] font-semibold text-[#1e293b]">
            {title}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${title} — information`}
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition ${
            open
              ? "border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-[0_6px_14px_-8px_rgba(29,78,216,0.9)]"
              : "border-[#cbd8e8] bg-white text-[#1d4ed8] hover:border-[#93c5fd] hover:bg-[#eff6ff]"
          }`}
        >
          i
        </button>
      </div>

      {open ? (
        <div className="motion-panel absolute end-0 z-40 mt-2 w-[min(22rem,90vw)] rounded-2xl border border-[#dbe4f0] bg-white p-4 text-[12px] leading-relaxed text-[#475569] shadow-[0_24px_50px_-24px_rgba(15,23,42,0.45)]">
          {children}
        </div>
      ) : null}
    </div>
  );
}
