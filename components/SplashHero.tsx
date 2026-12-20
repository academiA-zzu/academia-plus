"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SplashWordmark } from "@/components/SplashWordmark";
import { useT } from "@/components/LocaleProvider";

type Chip = {
  key: string;
  label: string;
  position: string;
  accent: string;
  icon: React.ReactNode;
};

const CHIPS: Chip[] = [
  {
    key: "a",
    label: "Student campus map",
    position: "left-[6%] top-[27%]",
    accent:
      "bg-[#22d3ee]/20 text-[#a5f3fc] ring-[#67e8f9]/45 shadow-[0_0_22px_-4px_rgba(34,211,238,0.55)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" strokeLinejoin="round" />
        <circle cx="12" cy="10.8" r="2.3" />
      </svg>
    ),
  },
  {
    key: "b",
    label: "Attendance",
    position: "right-[7%] top-[21%]",
    accent:
      "bg-[#34d399]/20 text-[#a7f3d0] ring-[#6ee7b7]/45 shadow-[0_0_22px_-4px_rgba(52,211,153,0.5)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.2 12.4 2.6 2.6 5-5.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "c",
    label: "Class routine",
    position: "bottom-[24%] right-[10%]",
    accent:
      "bg-[#818cf8]/20 text-[#c7d2fe] ring-[#a5b4fc]/45 shadow-[0_0_22px_-4px_rgba(129,140,248,0.5)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "d",
    label: "Notices",
    position: "bottom-[26%] left-[8%]",
    accent:
      "bg-[#fbbf24]/20 text-[#fde68a] ring-[#fcd34d]/45 shadow-[0_0_22px_-4px_rgba(251,191,36,0.5)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M4 10v4a1 1 0 0 0 1 1h2l5 3.5v-13L7 9H5a1 1 0 0 0-1 1Z" strokeLinejoin="round" />
        <path d="M16 9.2a4 4 0 0 1 0 5.6M18.5 6.8a7.5 7.5 0 0 1 0 10.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: "e",
    label: "EMA support",
    position: "left-[27%] top-[12%]",
    accent:
      "bg-[#c084fc]/20 text-[#e9d5ff] ring-[#d8b4fe]/45 shadow-[0_0_22px_-4px_rgba(192,132,252,0.5)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9 12 3.5Z" strokeLinejoin="round" />
        <path d="M18.5 16.5 19.3 19l2.5.8-2.5.8-.8 2.5-.8-2.5-2.5-.8 2.5-.8.8-2.5Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "f",
    label: "Leave & documents",
    position: "right-[24%] bottom-[11%]",
    accent:
      "bg-[#38bdf8]/20 text-[#bae6fd] ring-[#7dd3fc]/45 shadow-[0_0_22px_-4px_rgba(56,189,248,0.5)]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
        <path d="M14 3.5V8h4M9 12.5h6M9 16h4" strokeLinecap="round" />
      </svg>
    ),
  },
];

const PARTICLES = [
  { left: "12%", top: "18%", delay: "0s", duration: "11s", size: 3 },
  { left: "22%", top: "76%", delay: "-2.5s", duration: "13s", size: 2 },
  { left: "34%", top: "34%", delay: "-5s", duration: "9s", size: 2.5 },
  { left: "48%", top: "14%", delay: "-1.5s", duration: "12s", size: 2 },
  { left: "59%", top: "82%", delay: "-6.5s", duration: "14s", size: 3 },
  { left: "71%", top: "24%", delay: "-3.5s", duration: "10s", size: 2 },
  { left: "84%", top: "70%", delay: "-7.5s", duration: "12.5s", size: 2.5 },
  { left: "91%", top: "42%", delay: "-4.2s", duration: "11.5s", size: 2 },
  { left: "41%", top: "88%", delay: "-8s", duration: "15s", size: 2 },
  { left: "66%", top: "48%", delay: "-0.8s", duration: "10.5s", size: 1.5 },
];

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
          light beam, slow particles and a quiet vignette. All decorative. */}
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
        className="splash-aurora splash-aurora-c pointer-events-none absolute rounded-full"
      />
      <div
        aria-hidden
        className="splash-beam pointer-events-none absolute inset-y-0 -left-1/3 w-1/3"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-[linear-gradient(to_top,rgba(2,10,24,0.65),transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_18%,rgba(2,10,24,0.58)_100%)]"
      />

      {/* Slow drifting particles. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {PARTICLES.map((p, index) => (
          <span
            key={index}
            className="splash-particle absolute rounded-full bg-[#bae6fd]"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Orbital rings around the wordmark: the outer field turns slowly, the
          inner dashed ring turns the other way. */}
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
          <circle cx="380" cy="380" r="322" strokeOpacity="0.14" />
          <circle
            cx="380"
            cy="380"
            r="262"
            strokeOpacity="0.16"
            strokeDasharray="2 12"
            strokeLinecap="round"
          />
          <circle cx="380" cy="380" r="198" strokeOpacity="0.09" />
          <path
            d="M380 58v38M380 664v38M58 380h38M664 380h38"
            strokeOpacity="0.24"
            strokeLinecap="round"
          />
        </svg>
        <svg
          viewBox="0 0 760 760"
          fill="none"
          className="splash-orbit-reverse absolute inset-0 h-full w-full text-white"
          stroke="currentColor"
        >
          <circle
            cx="380"
            cy="380"
            r="150"
            strokeOpacity="0.16"
            strokeDasharray="1 22"
            strokeLinecap="round"
          />
        </svg>
        <span className="splash-orbit-dot absolute left-1/2 top-[7.5%] h-2 w-2 -translate-x-1/2 rounded-full bg-[#7dd3fc] shadow-[0_0_20px_rgba(125,211,252,0.9)]" />
        <span className="splash-orbit-dot splash-orbit-dot-b absolute bottom-[7.5%] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-white/70 shadow-[0_0_14px_rgba(255,255,255,0.7)]" />
        <span className="splash-orbit-dot splash-orbit-dot-c absolute left-[7.5%] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#a5b4fc] shadow-[0_0_16px_rgba(165,180,252,0.85)]" />
      </div>

      {/* Soft topographic lines across the lower-right corner. */}
      <svg
        aria-hidden
        viewBox="0 0 620 420"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        className="splash-contours pointer-events-none absolute bottom-0 end-0 h-[46vh] w-[min(58vw,620px)] text-white opacity-[0.14]"
      >
        <path d="M-30 356C88 268 176 394 318 286S512 146 670 236" />
        <path d="M-30 392C96 306 190 422 336 318S532 178 670 262" />
        <path d="M-30 318C80 232 162 360 300 252S494 112 670 206" />
        <path d="M-30 280C70 198 150 322 282 220S478 80 670 172" />
      </svg>

      {/* Top-left brand text (the square A+ mark is gone). */}
      <div className="pointer-events-none absolute left-5 top-5 z-20 flex items-center gap-2.5 sm:left-7 sm:top-7">
        <span
          aria-hidden
          className="splash-brand-bar h-7 w-1 rounded-full bg-gradient-to-b from-[#7dd3fc] via-[#38bdf8] to-[#2563eb] shadow-[0_0_14px_rgba(56,189,248,0.7)]"
        />
        <span className="flex flex-col leading-tight">
          <span
            dir="ltr"
            className="text-[14px] font-bold tracking-[-0.01em] text-white sm:text-[15px]"
          >
            AcademiA+
          </span>
          <span className="mt-0.5 max-w-[190px] text-[9px] font-semibold uppercase leading-[1.4] tracking-[0.16em] text-white/65 sm:max-w-none sm:text-[9.5px] sm:tracking-[0.2em]">
            {t("Smart Campus Student Support System")}
          </span>
        </span>
      </div>

      {/* Floating feature chips frame the wordmark on wide screens and drift
          along separate slow paths, so the campus feels alive behind the name. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
      >
        {CHIPS.map((chip) => (
          <div
            key={chip.key}
            className={`splash-chip splash-chip-${chip.key} absolute flex items-center gap-2.5 rounded-2xl px-4 py-2.5 ${chip.position}`}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ring-1 ${chip.accent}`}
            >
              {chip.icon}
            </span>
            <span className="splash-chip-label whitespace-nowrap text-[13px] font-bold tracking-[0.012em] text-white">
              {t(chip.label)}
            </span>
          </div>
        ))}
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
    </section>
  );
}
