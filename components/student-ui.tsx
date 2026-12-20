/**
 * Shared decorative artwork and small server-safe touches for the student
 * workspace. Purely presentational: no strings passed to t() here, and every
 * drawing is hidden from assistive technology.
 */

/** Navy hero backdrop used by the dashboard, course plan and other hero panels. */
export function HeroArt({ mark = "A+" }: { mark?: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="hero-grid-lines" />
      <div className="hero-aurora absolute -end-16 -top-24 h-72 w-72 rounded-full bg-[#3b82f6]/25 blur-3xl" />
      <div className="hero-aurora absolute -bottom-24 start-1/3 h-56 w-56 rounded-full bg-[#0ea5e9]/15 blur-3xl" />
      <span className="hero-sheen pointer-events-none absolute inset-y-0 start-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent" />
      <svg
        viewBox="0 0 560 280"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        className="hero-contours absolute inset-y-0 end-0 h-full w-[72%] text-white opacity-[0.14]"
      >
        <path d="M-20 232 C 72 164, 144 258, 254 186 S 402 96, 580 168" />
        <path d="M-20 254 C 80 190, 154 278, 270 208 S 420 122, 580 190" />
        <path d="M-20 206 C 64 140, 132 230, 236 160 S 384 66, 580 142" />
        <path d="M-20 178 C 58 118, 122 198, 218 132 S 372 38, 580 112" />
        <circle cx="430" cy="112" r="78" />
        <circle cx="430" cy="112" r="104" strokeDasharray="3 6" />
        <path d="M430 30v26M430 168v26M348 112h26M486 112h26" />
      </svg>
      <span className="hero-watermark absolute -bottom-10 end-1 select-none text-[148px] font-black leading-none tracking-[-0.09em] text-white/[0.06] sm:-bottom-14 sm:text-[184px]">
        {mark}
      </span>
    </div>
  );
}

/** Small inline check mark used by status lists and checklist rows. */
export function CheckMark({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12.5l4.2 4L19 7" />
    </svg>
  );
}
