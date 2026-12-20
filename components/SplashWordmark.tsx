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
    <div className="relative flex flex-col items-center">
      <span
        dir="ltr"
        aria-hidden
        className="splash-word relative flex select-none items-baseline rounded-2xl text-[clamp(3.4rem,12.5vw,9.5rem)] font-semibold leading-none tracking-[-0.045em] transition-[filter] duration-500 hover:drop-shadow-[0_0_32px_rgba(147,197,253,0.45)]"
        style={{ perspective: "900px" }}
      >
        {letters.map((letter, index) => (
          <span
            key={`${letter}-${index}`}
            className={`splash-letter ${
              letter === "+"
                ? "splash-plus bg-gradient-to-br from-white via-[#dbeafe] to-[#7dd3fc] bg-clip-text text-transparent"
                : ""
            }`}
            style={{ animationDelay: `${index * 85}ms` }}
          >
            {letter}
          </span>
        ))}
      </span>

      <div className="splash-rule mt-7 flex items-center gap-3">
        <span aria-hidden className="h-px w-8 bg-gradient-to-r from-transparent to-white/40 sm:w-12" />
        <p className="text-center text-[10px] uppercase tracking-[0.32em] text-white/60 sm:text-[11px]">
          {t("Smart Campus Student Support System")}
        </p>
        <span aria-hidden className="h-px w-8 bg-gradient-to-l from-transparent to-white/40 sm:w-12" />
      </div>
    </div>
  );
}
