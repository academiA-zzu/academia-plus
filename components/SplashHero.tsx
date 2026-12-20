"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SplashWordmark } from "@/components/SplashWordmark";
import { useT } from "@/components/LocaleProvider";

/**
 * The welcome hero is one large door. Clicking anywhere lets the wordmark
 * fade and lift away, then opens the sign-in. The decorative stage around it
 * is aria-hidden and reduced-motion safe; the wordmark remains the invitation.
 */
export function SplashHero() {
  const router = useRouter();
  const t = useT();
  const [leaving, setLeaving] = useState(false);

  function enter() {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => router.push("/signin?from=welcome"), 380);
  }

  return (
    <section
      role="link"
      tabIndex={0}
      aria-label="Enter AcademiA+"
      onClick={enter}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") enter();
      }}
      className="splash-stage relative flex min-h-screen cursor-pointer items-center justify-center overflow-hidden px-6 outline-none"
    >
      {/* Layered atmosphere: drifting aurora, fine blueprint grid, a diagonal
          light beam and a quiet vignette. All decorative. */}
      <div aria-hidden className="splash-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="splash-aurora splash-aurora-a pointer-events-none absolute -left-[14%] top-[-18%] h-[62vmax] w-[62vmax] rounded-full"
      />
      <div
        aria-hidden
        className="splash-aurora splash-aurora-b pointer-events-none absolute -right-[18%] bottom-[-24%] h-[58vmax] w-[58vmax] rounded-full"
      />
      <div
        aria-hidden
        className="splash-beam pointer-events-none absolute inset-y-0 -left-1/3 w-1/3"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_18%,rgba(2,10,24,0.58)_100%)]"
      />

      {/* Orbital rings around the wordmark. */}
      <div
        aria-hidden
        className="splash-orbits pointer-events-none absolute left-1/2 top-1/2 h-[min(88vw,760px)] w-[min(88vw,760px)] -translate-x-1/2 -translate-y-1/2"
      >
        <svg
          viewBox="0 0 760 760"
          fill="none"
          className="h-full w-full"
          stroke="currentColor"
        >
          <circle cx="380" cy="380" r="322" strokeOpacity="0.12" />
          <circle
            cx="380"
            cy="380"
            r="262"
            strokeOpacity="0.14"
            strokeDasharray="2 12"
            strokeLinecap="round"
          />
          <circle cx="380" cy="380" r="198" strokeOpacity="0.08" />
          <path
            d="M380 58v38M380 664v38M58 380h38M664 380h38"
            strokeOpacity="0.22"
            strokeLinecap="round"
          />
        </svg>
        <span className="splash-orbit-dot absolute left-1/2 top-[7.5%] h-2 w-2 -translate-x-1/2 rounded-full bg-[#7dd3fc] shadow-[0_0_20px_rgba(125,211,252,0.9)]" />
        <span className="splash-orbit-dot splash-orbit-dot-b absolute bottom-[7.5%] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white/70 shadow-[0_0_14px_rgba(255,255,255,0.7)]" />
      </div>

      {/* Soft topographic lines across the lower-right corner. */}
      <svg
        aria-hidden
        viewBox="0 0 620 420"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="splash-contours pointer-events-none absolute bottom-0 end-0 h-[46vh] w-[min(58vw,620px)] text-white opacity-[0.12]"
      >
        <path d="M-30 356C88 268 176 394 318 286S512 146 670 236" />
        <path d="M-30 392C96 306 190 422 336 318S532 178 670 262" />
        <path d="M-30 318C80 232 162 360 300 252S494 112 670 206" />
        <path d="M-30 280C70 198 150 322 282 220S478 80 670 172" />
      </svg>

      {/* Top-left brand mark. */}
      <div className="pointer-events-none absolute left-5 top-5 z-20 flex items-center gap-3 sm:left-7 sm:top-7">
        <span dir="ltr" className="splash-mark relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.08] text-[13px] font-black tracking-tight text-white shadow-[0_16px_34px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/20 backdrop-blur-xl">
          A+
          <span
            aria-hidden
            className="splash-mark-dot absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#7dd3fc] shadow-[0_0_16px_rgba(125,211,252,0.9)] ring-2 ring-[#04162e]"
          />
        </span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span dir="ltr" className="text-[12.5px] font-semibold text-white/90">
            AcademiA+
          </span>
          <span className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.2em] text-white/45">
            {t("Smart Campus Student Support System")}
          </span>
        </span>
      </div>

      {/* Floating role chips frame the wordmark on wide screens. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
      >
        <div className="splash-chip splash-chip-a absolute left-[10%] top-[27%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#38bdf8]/15 text-[#bae6fd] ring-1 ring-[#7dd3fc]/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z" strokeLinejoin="round" />
              <path d="M7 12v4.2c1.7 1.5 8.3 1.5 10 0V12M21 9.5v5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-[11.5px] font-semibold tracking-wide text-white/80">
            {t("Student")}
          </span>
        </div>
        <div className="splash-chip splash-chip-b absolute right-[9%] top-[24%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#818cf8]/15 text-[#c7d2fe] ring-1 ring-[#a5b4fc]/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <rect x="3.5" y="4.5" width="17" height="11.5" rx="2" />
              <path d="M8 20h8M12 16v4M7.5 11l2.5-2 2.5 2 3.5-3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-[11.5px] font-semibold tracking-wide text-white/80">
            {t("Faculty")}
          </span>
        </div>
        <div className="splash-chip splash-chip-c absolute bottom-[24%] right-[13%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fbbf24]/15 text-[#fde68a] ring-1 ring-[#fcd34d]/25">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <path d="M12 3.5 19 6v5.5c0 4-2.9 7.2-7 9-4.1-1.8-7-5-7-9V6l7-2.5Z" strokeLinejoin="round" />
              <path d="m9 12 2.2 2.2L15.5 10" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-[11.5px] font-semibold tracking-wide text-white/80">
            {t("Administrator")}
          </span>
        </div>
        <div className="splash-chip splash-chip-d absolute bottom-[27%] left-[12%] flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white/80 ring-1 ring-white/20">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
              <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" strokeLinejoin="round" />
              <circle cx="12" cy="10.8" r="2.3" />
            </svg>
          </span>
          <span className="text-[11.5px] font-semibold tracking-wide text-white/80">
            {t("Campus map")}
          </span>
        </div>
      </div>

      <div
        className={`relative z-20 transition-all duration-300 ease-out ${
          leaving ? "-translate-y-4 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div
          aria-hidden
          className="splash-halo pointer-events-none absolute left-1/2 top-1/2 h-[125%] w-[125%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        />
        <SplashWordmark />
      </div>

      <p className="splash-hint pointer-events-none absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.07] px-3 py-2.5 text-[9.5px] font-medium uppercase tracking-[0.09em] text-white/80 shadow-[0_18px_38px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:px-4 sm:text-[10.5px] sm:tracking-[0.16em]">
        <span aria-hidden className="splash-hint-dot h-1.5 w-1.5 rounded-full bg-[#7dd3fc]" />
        {t("Tap anywhere to continue")}
      </p>
    </section>
  );
}
