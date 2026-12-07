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
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5">
        <span className="text-[11.5px] font-medium text-[#475569]">
          {title}
        </span>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={`${title} — information`}
          className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold transition ${
            open
              ? "border-[#1d4ed8] bg-[#1d4ed8] text-white"
              : "border-[#cbd5e1] text-[#1d4ed8] hover:bg-[#eff6ff]"
          }`}
        >
          i
        </button>
      </div>

      {open ? (
        <div className="motion-panel absolute right-0 z-40 mt-2 w-[min(22rem,90vw)] rounded-xl border border-[#e5e7eb] bg-white p-4 text-[12px] leading-relaxed text-[#475569] shadow-[0_24px_50px_-24px_rgba(20,37,61,0.45)]">
          {children}
        </div>
      ) : null}
    </div>
  );
}
