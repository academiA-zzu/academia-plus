"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";

/**
 * Contact and support, available from every page.
 *
 * The screenshot reference is a help assistant: a small animated mark at the
 * edge, opening a quiet support card. No invented email address or phone number
 * is shown; account problems go to the administrator who created the account,
 * and technical reports go to the real public repository.
 */
export function ContactWidget() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [tucked, setTucked] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Reading down the page, the mark steps out of the corner so it never sits on
  // top of the numbers being read; the first upward scroll brings it back. This
  // is what the Arabic report saw as the button covering a row (DEF-06).
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (now > last + 8 && now > 220) setTucked(true);
      else if (now < last - 8) setTucked(false);
      last = now;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="fixed bottom-5 end-5 z-[1400] transition-transform duration-300 sm:bottom-6 sm:end-6"
      style={tucked && !open ? { transform: "translateY(190%)" } : undefined}
    >
      {open ? (
        <section
          role="dialog"
          aria-label={t("AcademiA+ contact and support")}
          className="motion-panel mb-3 w-[min(22.5rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white shadow-[0_28px_65px_-25px_rgba(8,38,66,0.5)]"
        >
          <div className="flex items-center gap-3 bg-gradient-to-br from-[#0b1526] to-[#12294d] px-4 py-4 text-white">
            <span
              dir="ltr"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[13px] font-bold text-[#1d4ed8] shadow-sm"
            >
              A+
            </span>
            <div className="min-w-0 flex-1">
              <p dir="ltr" className="text-[14px] font-semibold">
                {t("AcademiA+ Support")}
              </p>
              <p className="text-[11px] text-white/60">
                {t("Contact, account access and technical help")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("Close contact panel")}
              className="rounded-md px-2 py-1 text-white/70 hover:bg-white/10 hover:text-white"
            >
              ×
            </button>
          </div>

          <div className="space-y-1 p-2.5">
            <Link
              href="/signin"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f7fa]"
            >
              <span className="block text-[12.5px] font-semibold text-[#0f172a]">
                {t("Sign in / Log in")}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748b]">
                {t("Choose your university and role to open your workspace.")}
              </span>
            </Link>
            <Link
              href="/support"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f7fa]"
            >
              <span className="block text-[12.5px] font-semibold text-[#0f172a]">
                {t("Live chat with Team {team}", { team: "AcademiA+" })}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748b]">
                {t("Signed-in users can chat with the project administrator.")}
              </span>
            </Link>
            <a
              href="mailto:nakhkhottro@gmail.com?subject=AcademiA%2B%20support&body=Hello%20Team%20AcademiA%2B%2C%0A%0A"
              className="block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f7fa]"
            >
              <span className="block text-[12.5px] font-semibold text-[#0f172a]">
                {t("Email Team {team}", { team: "AcademiA+" })}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748b]">
                nakhkhottro@gmail.com · {t("opens your email application")}
              </span>
            </a>
            <Link
              href="/student/ema"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f7fa]"
            >
              <span className="block text-[12.5px] font-semibold text-[#0f172a]">
                {t("Ask EMA")}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748b]">
                {t("Students can ask about their own attendance, classes and records.")}
              </span>
            </Link>
            <a
              href="https://github.com/academiA-zzu/academia-plus/issues"
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f7fa]"
            >
              <span className="block text-[12.5px] font-semibold text-[#0f172a]">
                {t("Report a technical issue")}
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-[#64748b]">
                {t("Open the project issue tracker on GitHub.")}
              </span>
            </a>
          </div>

          <p className="border-t border-[#eef0f3] px-4 py-3 text-[10.5px] leading-relaxed text-[#64748b]">
            {t("Cannot access your account? Contact the university administrator who created it. AcademiA+ has no public sign-up.")}
          </p>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={
          open ? t("Close AcademiA+ support") : t("Contact AcademiA+ support")
        }
        className="group relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1d4ed8] text-white shadow-[0_14px_32px_-12px_rgba(29,78,216,0.75)] ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-[#1e40af] sm:h-14 sm:w-14"
      >
        <span
          aria-hidden
          className="contact-ring absolute inset-0 rounded-2xl border border-[#60a5fa]"
        />
        <span
          aria-hidden
          className="contact-orbit absolute h-14 w-14 rounded-full sm:h-16 sm:w-16"
        >
          <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#93c5fd]" />
        </span>
        <span
          dir="ltr"
          className="relative text-[16px] font-bold tracking-tight"
        >
          A+
        </span>
        <span className="sr-only">{t("Contact and support")}</span>
      </button>
    </div>
  );
}
