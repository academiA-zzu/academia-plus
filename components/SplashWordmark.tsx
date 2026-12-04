import Link from "next/link";

/**
 * The name, and nothing else.
 *
 * Each letter rolls up out of the floor and settles, then the whole word
 * breathes slowly. The animation is pure CSS so the page stays a server
 * component — no JavaScript is needed to get someone through this door.
 *
 * Screen readers get one link labelled "Enter AcademiA+" instead of nine
 * letters, and prefers-reduced-motion turns the movement off entirely.
 */
export function SplashWordmark() {
  const letters = "AcademiA+".split("");

  return (
    <div className="flex flex-col items-center">
      <Link
        href="/signin?from=welcome"
        aria-label="Enter AcademiA+"
        className="group rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0b4a8f]"
      >
        <span
          aria-hidden
          className="splash-word flex select-none items-baseline text-[clamp(3.4rem,13vw,10rem)] font-semibold leading-none tracking-tight transition-[filter] duration-500 group-hover:drop-shadow-[0_0_28px_rgba(255,255,255,0.35)]"
          style={{ perspective: "900px" }}
        >
          {letters.map((letter, index) => (
            <span
              key={`${letter}-${index}`}
              className="splash-letter"
              style={{ animationDelay: `${index * 85}ms` }}
            >
              {letter}
            </span>
          ))}
        </span>
      </Link>

      <p className="mt-7 text-[11px] uppercase tracking-[0.34em] text-white/55">
        Smart Campus Student Support System
      </p>

      <p className="splash-hint mt-14 text-xs tracking-wide text-white/70">
        Click the name to continue
      </p>
    </div>
  );
}
