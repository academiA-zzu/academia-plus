"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { UnreadBadge } from "@/components/UnreadBadge";
import { useT } from "@/components/LocaleProvider";
import { NavIcon } from "@/components/module-icons";

export type MobileMenuLink = {
  href: string;
  label: string;
  icon: string;
};

export type MobileMenuGroup = {
  label: string;
  links: MobileMenuLink[];
};

function initials(name: string | null | undefined) {
  if (!name) return "ST";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/**
 * A full-height navigation drawer for phones and small tablets.
 *
 * The horizontal strip under the masthead stays for quick hops; this drawer is
 * where the complete grouped menu, the account block and sign-out live so the
 * mobile header never has to crowd them into one row.
 */
export function MobileMenu({
  area,
  groups,
  profile,
  homeHref,
  unreadHref,
}: {
  area: string;
  groups: MobileMenuGroup[];
  profile: Profile;
  homeHref: string;
  unreadHref: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    function onResize() {
      if (window.innerWidth >= 1024) setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("Open menu")}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfe6f0] bg-white text-[#334155] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#cbd6e5] hover:bg-[#f8fafc] hover:text-[#1d4ed8]"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-[18px] w-[18px]"
        >
          <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
        </svg>
      </button>

      {open
        ? createPortal(
            // Portalled to <body>: the masthead uses backdrop-blur, which
            // otherwise becomes the containing block for a fixed overlay and
            // would trap the drawer inside the header's height.
            <div className="fixed inset-0 z-[1700] lg:hidden">
              <button
                type="button"
                tabIndex={-1}
                aria-label={t("Close menu")}
                onClick={() => setOpen(false)}
                className="drawer-backdrop absolute inset-0 h-full w-full cursor-default bg-[#0b1526]/50 backdrop-blur-[2px]"
              />
              <aside
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={t("Navigation")}
                className="motion-panel absolute inset-y-0 end-0 flex w-[min(21rem,88vw)] flex-col overflow-hidden bg-[#fbfcfe] shadow-[-24px_0_60px_-30px_rgba(8,24,48,0.55)] rtl:shadow-[24px_0_60px_-30px_rgba(8,24,48,0.55)]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#e6ebf3] bg-white px-4 py-3.5">
                  <Link
                    href={homeHref}
                    onClick={() => setOpen(false)}
                    className="flex min-w-0 items-center gap-2.5"
                  >
                    <span
                      dir="ltr"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[12px] font-bold text-white shadow-[0_6px_14px_-8px_rgba(29,78,216,0.9)]"
                    >
                      A+
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[14px] font-semibold tracking-tight text-[#0f172a]">
                        <span dir="ltr">AcademiA+</span>
                      </span>
                      <span className="block truncate text-[10.5px] text-[#64748b]">
                        {area}
                      </span>
                    </span>
                  </Link>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t("Close menu")}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#dfe6f0] bg-white text-[#475569] transition hover:bg-[#f5f8fc] hover:text-[#0f172a]"
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="h-4 w-4"
                    >
                      <path
                        d="m6 6 12 12M18 6 6 18"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>

                <div className="border-b border-[#e6ebf3] bg-white px-4 py-3">
                  <div className="rounded-xl border border-[#e6ebf3] bg-[#f8fafc] px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#dbeafe] to-[#eff6ff] text-[11.5px] font-bold text-[#1d4ed8] ring-2 ring-white">
                        {initials(profile.full_name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-semibold text-[#0f172a]">
                          {profile.full_name}
                        </span>
                        <span className="block truncate text-[10.5px] text-[#64748b]">
                          {profile.university ?? area}
                          {profile.student_no ? ` · ${profile.student_no}` : ""}
                          {profile.staff_no ? ` · ${profile.staff_no}` : ""}
                        </span>
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#e6ebf3] pt-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#94a3b8]">
                        {t("Language")}
                      </span>
                      <LanguageSwitcher />
                    </div>
                  </div>
                </div>

                <nav
                  aria-label={t("Navigation")}
                  className="nav-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4"
                >
                  {groups.map((group) => (
                    <div key={group.label}>
                      <p className="px-3 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#94a3b8]">
                        {group.label}
                      </p>
                      <ul className="mt-1.5 space-y-0.5">
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <Link
                              href={link.href}
                              onClick={() => setOpen(false)}
                              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#475569] transition hover:bg-white hover:text-[#0f172a] hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                            >
                              <span className="text-[#64748b]">
                                <NavIcon path={link.icon} />
                              </span>
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>

                <div className="border-t border-[#e6ebf3] bg-white p-4">
                  <div className="mb-2.5 empty:hidden">
                    <UnreadBadge href={unreadHref} />
                  </div>
                  <Link
                    href="/feedback"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#dbe4f0] bg-[#f8fbff] px-3 py-2.5 text-[12px] font-semibold text-[#1d4ed8] transition hover:border-[#bfdbfe] hover:bg-[#eff6ff]"
                  >
                    {t("Send feedback")}
                  </Link>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <Link
                      href="/account/password"
                      onClick={() => setOpen(false)}
                      className="flex min-h-[38px] items-center justify-center rounded-xl border border-[#dfe6f0] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#475569] transition hover:bg-[#f8fafc]"
                    >
                      {t("Password")}
                    </Link>
                    <form action={signOut}>
                      <button
                        type="submit"
                        className="flex min-h-[38px] w-full items-center justify-center rounded-xl border border-[#dfe6f0] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#475569] transition hover:border-[#fecaca] hover:bg-red-50 hover:text-red-700"
                      >
                        {t("Sign out")}
                      </button>
                    </form>
                  </div>
                </div>
              </aside>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
