"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { ChinaClock } from "@/components/ChinaClock";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SessionGuard } from "@/components/SessionGuard";
import { UnreadBadge } from "@/components/UnreadBadge";
import { useT } from "@/components/LocaleProvider";
import { NavIcon, staffIcon } from "@/components/module-icons";
import { Badge } from "@/components/ui";

export type StaffLink = { href: string; label: string };
export type StaffGroup = { label: string; links: string[] };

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
 * The staff shell — shared by the faculty workspace and the administration.
 *
 * It is the student shell's twin on purpose: same 248 px rail, same hairline
 * borders, same single accent. Only the navigation and the area label change,
 * so a person moving between the two consoles never has to relearn the layout.
 */
export function StaffShell({
  profile,
  area,
  links,
  groups,
  title,
  subtitle,
  current,
  badge,
  children,
}: {
  profile: Profile;
  area: string;
  links: StaffLink[];
  groups: StaffGroup[];
  title: string;
  subtitle: string;
  current: string;
  badge?: string;
  children: ReactNode;
}) {
  const t = useT();

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#0f172a] lg:grid lg:grid-cols-[248px_1fr]">
      <SessionGuard />
      {/* Desktop rail */}
      <aside className="hidden flex-col border-r border-[#e5e7eb] bg-white px-4 pb-5 pt-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href={links[0].href} className="flex items-center gap-2.5 px-2">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d4ed8] text-[13px] font-bold tracking-tight text-white"
            dir="ltr"
          >
            A+
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-[#0f172a]">
              <span dir="ltr">AcademiA+</span>
            </span>
            <span className="block text-[11px] text-[#64748b]">{t(area)}</span>
          </span>
        </Link>

        <div className="mx-2 mt-5 border-y border-[#eef0f3] py-3">
          <p className="text-[11px] text-[#64748b]">{t("Signed in at")}</p>
          <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#1e293b]">
            {profile.university ?? t("University")}
          </p>
        </div>

        <nav
          className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1"
          aria-label={t(area)}
        >
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 text-[11px] font-medium text-[#64748b]">
                {t(group.label)}
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {group.links.map((href) => {
                  const label =
                    links.find((link) => link.href === href)?.label ?? href;
                  const active = current === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition ${
                          active
                            ? "bg-[#eff6ff] font-medium text-[#1d4ed8]"
                            : "text-[#475569] hover:bg-[#f5f7fa] hover:text-[#0f172a]"
                        }`}
                      >
                        <span
                          className={
                            active ? "text-[#1d4ed8]" : "text-[#64748b]"
                          }
                        >
                          <NavIcon path={staffIcon(href)} />
                        </span>
                        {t(label)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-4 border-t border-[#eef0f3] pt-4">
          <div className="flex items-center gap-2.5 px-1.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[11px] font-semibold text-[#1d4ed8]">
              {initials(profile.full_name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium leading-tight text-[#1e293b]">
                {profile.full_name}
              </p>
              <p className="tabular text-[10.5px] text-[#64748b]">
                {profile.staff_no ?? t("Staff")}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 px-1.5 text-[11.5px]">
            <Link
              href="/account/password"
              className="text-[#64748b] transition hover:text-[#1d4ed8]"
            >
              {t("Password")}
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="text-[#64748b] transition hover:text-[#1d4ed8]"
              >
                {t("Sign out")}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile masthead */}
      <div className="lg:hidden">
        <header className="border-b border-[#e5e7eb] bg-white px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Link href={links[0].href} className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-[12px] font-bold text-white"
                dir="ltr"
              >
                A+
              </span>
              <span>
                <span className="block text-[14px] font-semibold leading-tight text-[#0f172a]">
                  AcademiA+
                </span>
                <span className="block max-w-[190px] truncate text-[10.5px] text-[#64748b]">
                  {t(area)} · {profile.university}
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <UnreadBadge href="/faculty/messages" />
              <LanguageSwitcher />
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-[11px] text-[#475569]"
                >
                  {t("Sign out")}
                </button>
              </form>
            </div>
          </div>
          <p className="mt-2 text-[10.5px] text-[#64748b]">
            <ChinaClock />
          </p>
        </header>
        <nav
          className="flex gap-1.5 overflow-x-auto border-b border-[#e5e7eb] bg-white px-3 py-2.5"
          aria-label={t(area)}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current === link.href ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] transition ${
                current === link.href
                  ? "bg-[#eff6ff] font-medium text-[#1d4ed8]"
                  : "text-[#475569] hover:bg-[#f5f7fa]"
              }`}
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="display text-[24px] font-semibold leading-tight tracking-tight text-[#0f172a] sm:text-[28px]">
              {t(title)}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[#475569]">
              {t(subtitle)}
            </p>
          </div>
          <div className="hidden text-right lg:block">
            <div className="mb-2 flex items-center justify-end gap-2">
              <UnreadBadge href="/faculty/messages" />
              <LanguageSwitcher />
              {badge ? <Badge tone="info">{badge}</Badge> : null}
            </div>
            <p className="text-[11.5px] text-[#64748b]">
              <ChinaClock />
            </p>
            <p className="mt-1 text-[12px] font-medium text-[#334155]">
              {profile.full_name}
            </p>
            <Link
              href="/account/password"
              className="text-[11px] text-[#64748b] underline decoration-[#d5dae1] underline-offset-2 hover:text-[#1d4ed8]"
            >
              {t("Change password")}
            </Link>
          </div>
        </div>

        {children}

        <footer className="mt-10 border-t border-[#e5e7eb] pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="text-[12px] font-semibold text-[#334155]">
                {t("About AcademiA+")}
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#475569]">
                {t(
                  "AcademiA+ is one login for the whole campus day: attendance, routine, notices, leave documents, quizzes, results, a campus map and EMA — built by five Software Engineering students at Zhengzhou University. Numbers on this page are counted from the database, never estimated.",
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
              <Link
                href="/feedback"
                className="font-medium text-[#1d4ed8] hover:underline"
              >
                {t("Send feedback")}
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
