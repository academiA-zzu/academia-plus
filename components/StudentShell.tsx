"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { ChinaClock } from "@/components/ChinaClock";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MobileMenu } from "@/components/MobileMenu";
import { SessionGuard } from "@/components/SessionGuard";
import { UnreadBadge } from "@/components/UnreadBadge";
import { useT } from "@/components/LocaleProvider";
import { moduleIcon, NavIcon } from "@/components/module-icons";

export const studentLinks = [
  { href: "/student", label: "Today" },
  { href: "/student/routine", label: "Routine" },
  { href: "/student/attendance", label: "Attendance" },
  { href: "/student/notices", label: "Notices" },
  { href: "/student/messages", label: "Messages" },
  { href: "/student/quiz", label: "Quiz & exam" },
  { href: "/student/results", label: "Results" },
  { href: "/student/course-plan", label: "Course plan" },
  { href: "/student/activities", label: "Activities" },
  { href: "/student/leave", label: "Leave & documents" },
  { href: "/student/ema", label: "EMA support" },
  { href: "/student/map", label: "Campus map" },
  { href: "/student/notifications", label: "Alerts" },
  { href: "/student/profile", label: "Profile" },
] as const;

const groups = [
  {
    label: "Study",
    links: [
      "/student",
      "/student/routine",
      "/student/attendance",
      "/student/notices",
      "/student/messages",
      "/student/quiz",
    ],
  },
  {
    label: "Records",
    links: [
      "/student/results",
      "/student/course-plan",
      "/student/activities",
      "/student/leave",
      "/student/profile",
    ],
  },
  {
    label: "Support",
    links: ["/student/ema", "/student/map", "/student/notifications"],
  },
] as const;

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
 * The student shell: a light workspace with a quiet sidebar, one accent colour
 * and a single typographic scale. No gradients on content — the routine, map
 * and records carry the screen; the blue chrome only marks where you are.
 */
export function StudentShell({
  profile,
  title,
  subtitle,
  current,
  hero,
  headerActions,
  children,
}: {
  profile: Profile;
  title: string;
  subtitle: string;
  current: string;
  /** A page-specific header that replaces the standard title block (must contain the page h1). */
  hero?: ReactNode;
  /** Optional quick action rendered beside the standard page title. */
  headerActions?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const menuGroups = groups.map((group) => ({
    label: t(group.label),
    links: group.links.map((href) => ({
      href,
      label: t(
        studentLinks.find((link) => link.href === href)?.label ?? href,
      ),
      icon: moduleIcon(href),
    })),
  }));

  return (
    <div className="app-canvas min-h-screen text-[#0f172a] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <SessionGuard />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[2000] focus:rounded-xl focus:bg-[#1d4ed8] focus:px-4 focus:py-2.5 focus:text-[12px] focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {t("Skip to content")}
      </a>

      {/* Desktop sidebar */}
      <aside className="hidden flex-col border-e border-[#e4e9f2] bg-[linear-gradient(180deg,#ffffff_0%,#fcfdff_58%,#f3f8ff_100%)] px-3.5 pb-4 pt-5 backdrop-blur-xl lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link
          href="/student"
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[13px] font-bold tracking-tight text-white shadow-[0_8px_18px_-10px_rgba(29,78,216,0.9)] ring-1 ring-white/20"
            dir="ltr"
          >
            A+
          </span>
          <span className="leading-tight">
            <span className="block text-[15.5px] font-semibold tracking-[-0.02em] text-[#0f172a]">
              <span dir="ltr">AcademiA+</span>
            </span>
            <span className="mt-0.5 block text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#7b8aa0]">
              {t("Student portal")}
            </span>
          </span>
        </Link>

        <div className="mt-4 rounded-2xl border border-[#e6edf7] bg-[linear-gradient(160deg,#ffffff_0%,#f5f9ff_100%)] px-3 py-3 shadow-[inset_0_1px_0_#ffffff]">
          <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#7b8aa0]">
            {t("Enrolled at")}
          </p>
          <p className="mt-1 text-[12.5px] font-semibold leading-snug text-[#1e293b]">
            {profile.university ?? t("University")}
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#e8edf5] pt-2.5">
            <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#7b8aa0]">
              {t("Language")}
            </span>
            <LanguageSwitcher />
          </div>
        </div>

        <nav
          className="nav-scroll mt-4 flex-1 space-y-5 overflow-y-auto py-1 pe-1"
          aria-label="Student modules"
        >
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#94a3b8]">
                {t(group.label)}
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {group.links.map((href) => {
                  const label =
                    studentLinks.find((link) => link.href === href)?.label ??
                    href;
                  const active = current === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`student-nav-link group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] transition-colors duration-150 ${
                          active
                            ? "bg-white font-semibold text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-18px_rgba(29,78,216,0.55)] ring-1 ring-[#dbeafe]"
                            : "font-medium text-[#526077] hover:bg-[#f2f7fd] hover:text-[#0f172a]"
                        }`}
                      >
                        {active ? (
                          <span
                            aria-hidden
                            className="nav-marker absolute start-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-e-full bg-gradient-to-b from-[#60a5fa] to-[#1d4ed8]"
                          />
                        ) : null}
                        <span
                          className={
                            active
                              ? "text-[#1d4ed8]"
                              : "text-[#7b8aa0] transition-colors group-hover:text-[#475569]"
                          }
                        >
                          <NavIcon path={moduleIcon(href)} />
                        </span>
                        <span className="truncate">{t(label)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-3 border-t border-[#eef2f7] pt-3">
          <div className="rounded-2xl border border-[#e6edf7] bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_100%)] p-3 shadow-[inset_0_1px_0_#ffffff]">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1d4ed8] to-[#0b3b9e] text-[11px] font-bold text-white shadow-[0_6px_14px_-8px_rgba(29,78,216,0.9)] ring-2 ring-white">
                {initials(profile.full_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold leading-tight text-[#1e293b]">
                  {profile.full_name}
                </p>
                <p className="tabular mt-0.5 text-[10.5px] text-[#64748b]">
                  {profile.student_no ?? t("Student")}
                </p>
              </div>
            </div>
            <div className="mt-2.5 empty:hidden">
              <UnreadBadge href="/student/messages" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              <Link
                href="/account/password"
                className="flex min-h-[32px] items-center justify-center rounded-lg border border-[#e3e9f2] bg-white px-2 py-1.5 text-[11px] font-medium text-[#475569] transition hover:border-[#bfdbfe] hover:text-[#1d4ed8]"
              >
                {t("Password")}
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex min-h-[32px] w-full items-center justify-center rounded-lg border border-[#e3e9f2] bg-white px-2 py-1.5 text-[11px] font-medium text-[#475569] transition hover:border-[#fecaca] hover:bg-red-50 hover:text-red-700"
                >
                  {t("Sign out")}
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile masthead */}
        <div className="lg:hidden">
          <header className="sticky top-0 z-40 border-b border-[#e4e9f2] bg-white/90 px-4 py-3 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <Link href="/student" className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[12px] font-bold text-white shadow-[0_6px_14px_-8px_rgba(29,78,216,0.9)]"
                  dir="ltr"
                >
                  A+
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold leading-tight tracking-[-0.015em] text-[#0f172a]">
                    AcademiA+
                  </span>
                  <span className="block max-w-[170px] truncate text-[10.5px] text-[#64748b]">
                    {profile.university}
                  </span>
                </span>
              </Link>
              <div className="flex shrink-0 items-center gap-1.5">
                <MobileMenu
                  area={t("Student portal")}
                  groups={menuGroups}
                  profile={profile}
                  homeHref="/student"
                  unreadHref="/student/messages"
                />
              </div>
            </div>
            <div className="mt-2 flex items-center justify-end gap-2 text-[10.5px] text-[#64748b]">
              <ChinaClock />
            </div>
          </header>
          <nav
            className="hide-scrollbar flex gap-1.5 overflow-x-auto border-b border-[#e4e9f2] bg-white/85 px-3 py-2.5 backdrop-blur-xl lg:hidden"
            aria-label="Student modules"
          >
            {studentLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current === link.href ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11.5px] transition duration-150 active:scale-[0.97] ${
                  current === link.href
                    ? "border-[#bfdbfe] bg-[#eff6ff] font-semibold text-[#1d4ed8] shadow-[0_1px_2px_rgba(29,78,216,0.08)]"
                    : "border-transparent text-[#526077] hover:bg-[#f5f8fc]"
                }`}
              >
                <NavIcon path={moduleIcon(link.href)} className="h-3.5 w-3.5" />
                {t(link.label)}
              </Link>
            ))}
          </nav>
        </div>

        {/* Desktop utility bar */}
        <div className="sticky top-0 z-30 hidden items-center justify-between gap-4 border-b border-[#e4e9f2] bg-[#f5f8fc]/85 px-6 py-3 backdrop-blur-xl lg:flex lg:px-9">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e9f2] bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8]" />
              {t("Student portal")}
            </span>
            <span className="truncate text-[11.5px] text-[#7b8aa0]">
              {profile.university ?? t("University")}
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#64748b]">
            <ChinaClock />
          </span>
        </div>

        {/* pb-28 keeps the last line of every page clear of the floating support
            button, which sits at the bottom-end corner in both directions. */}
        <main
          id="main-content"
          tabIndex={-1}
          className="app-main mx-auto w-full max-w-[1160px] px-4 py-6 pb-28 outline-none sm:px-7 lg:px-9 lg:py-8"
        >
          {hero ? (
            hero
          ) : (
            <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-3xl">
                <span
                  aria-hidden
                  className="mb-3 block h-1 w-9 origin-left rounded-full bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd] rtl:origin-right"
                />
                <h1 className="display text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#0f172a] sm:text-[32px]">
                  {title}
                </h1>
                <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#5b6b82]">
                  {subtitle}
                </p>
              </div>
              {headerActions ? (
                <div className="shrink-0">{headerActions}</div>
              ) : null}
            </header>
          )}
          {children}

          <footer className="mt-12">
            <div className="flex flex-wrap items-start justify-between gap-5 rounded-2xl border border-[#e3e8f1] bg-white/75 px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] backdrop-blur">
              <div className="max-w-3xl">
                <p className="flex items-center gap-2 text-[12px] font-semibold text-[#334155]">
                  <span
                    aria-hidden
                    dir="ltr"
                    className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[8px] font-bold text-white shadow-[0_4px_10px_-6px_rgba(29,78,216,0.9)]"
                  >
                    A+
                  </span>
                  {t("About AcademiA+")}
                </p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#5b6b82]">
                  {t(
                    "AcademiA+ is one login for the whole student day: attendance, routine, notices, leave documents, quizzes, results, a campus map and EMA — built by five Software Engineering students at Zhengzhou University. Results and coordinates are never invented; they appear when the university supplies them.",
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
                <Link
                  href="/feedback"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dbe4f0] bg-white px-3.5 py-1.5 font-semibold text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-[#bfdbfe] hover:bg-[#eff6ff]"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      d="M5.5 5.5h13A1.5 1.5 0 0 1 20 7v8.5a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 3v-3h-1A1.5 1.5 0 0 1 4 15.5V7a1.5 1.5 0 0 1 1.5-1.5Z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {t("Send feedback")}
                </Link>
              </div>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

// The small display primitives live in components/ui.tsx so a server page can
// use them without importing this client shell. Re-exported here so the student
// screens that already import them keep working unchanged.
export { Badge, Card, EmptyState } from "@/components/ui";
