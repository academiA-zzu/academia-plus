"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SplashWordmark } from "@/components/SplashWordmark";
import { useT } from "@/components/LocaleProvider";

/**
 * The welcome hero is one large door. Clicking anywhere lets the wordmark
 * fade and lift away, then opens the sign-in. There is deliberately no
 * "click here" instruction: the whole name is the invitation.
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
      className="relative flex min-h-screen cursor-pointer items-center justify-center overflow-hidden px-6 outline-none"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[130vmin] w-[130vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 42%, transparent 68%)",
        }}
      />

      <div
        className={`relative transition-all duration-300 ease-out ${
          leaving ? "-translate-y-4 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <SplashWordmark />
      </div>

      <p className="splash-hint pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[10.5px] font-medium uppercase tracking-[0.16em] text-white/75 backdrop-blur-sm">
        {t("Tap anywhere to continue")}
      </p>
    </section>
  );
}
