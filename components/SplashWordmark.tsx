/**
 * The name, and nothing else.
 *
 * Each letter rolls up out of the floor and settles, then the whole word
 * breathes slowly. The click target lives in SplashHero, so the whole screen
 * is the door — there is no "click here" caption.
 */
import { useT } from "@/components/LocaleProvider";

export function SplashWordmark() {
  const t = useT();
  const letters = "AcademiA+".split("");

  return (
    <div className="flex flex-col items-center">
      <span
        dir="ltr"
        aria-hidden
        className="splash-word flex select-none items-baseline rounded-2xl text-[clamp(3.4rem,13vw,10rem)] font-semibold leading-none tracking-tight transition-[filter] duration-500 hover:drop-shadow-[0_0_28px_rgba(255,255,255,0.35)]"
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

      <p className="mt-7 text-[11px] uppercase tracking-[0.34em] text-white/55">
        {t("Smart Campus Student Support System")}
      </p>
    </div>
  );
}
