"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { ChinaClock } from "@/components/ChinaClock";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useT } from "@/components/LocaleProvider";
import { moduleIcon, NavIcon } from "@/components/module-icons";

export const studentLinks = [
  { href: "/student", label: "Today" },
  { href: "/student/routine", label: "Routine" },
  { href: "/student/attendance", label: "Attendance" },
  { href: "/student/notices", label: "Notices" },
  { href: "/student/quiz", label: "Quiz & exam" },
  { href: "/student/results", label: "Results" },
  { href: "/student/course-plan", label: "Course plan" },
  { href: "/student/leave", label: "Leave & documents" },
  { href: "/student/ema", label: "EMA support" },
  { href: "/student/map", label: "Campus map" },
  { href: "/student/notifications", label: "Alerts" },
] as const;

const groups = [
  {
    label: "Study",
    links: [
      "/student",
      "/student/routine",
      "/student/attendance",
      "/student/notices",
      "/student/quiz",
    ],
  },
  {
    label: "Records",
    links: ["/student/results", "/student/course-plan", "/student/leave"],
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
 * and a single typographic scale. No gradients, no decorative glows — the
 * content (routine, map, records) carries the screen.
 */
export function StudentShell({
  profile,
  title,
  subtitle,
  current,
  children,
}: {
  profile: Profile;
  title: string;
  subtitle: string;
  current: string;
  children: ReactNode;
}) {
  const t = useT();

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#0f172a] lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden flex-col border-r border-[#e5e7eb] bg-white px-4 pb-5 pt-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/student" className="flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d4ed8] text-[13px] font-bold tracking-tight text-white">
            A+
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-[#0f172a]">
              AcademiA+
            </span>
            <span className="block text-[11px] text-[#64748b]">
              {t("Student portal")}
            </span>
          </span>
        </Link>

        <div className="mx-2 mt-5 border-y border-[#eef0f3] py-3">
          <p className="text-[11px] text-[#8a94a3]">{t("Enrolled at")}</p>
          <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-[#1e293b]">
            {profile.university ?? t("University")}
          </p>
        </div>

        <nav
          className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1"
          aria-label="Student modules"
        >
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 text-[11px] font-medium text-[#8a94a3]">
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
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition ${
                          active
                            ? "bg-[#eff6ff] font-medium text-[#1d4ed8]"
                            : "text-[#475569] hover:bg-[#f5f7fa] hover:text-[#0f172a]"
                        }`}
                      >
                        <span
                          className={
                            active ? "text-[#1d4ed8]" : "text-[#8a94a3]"
                          }
                        >
                          <NavIcon path={moduleIcon(href)} />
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
              <p className="tabular text-[10.5px] text-[#8a94a3]">
                {profile.student_no ?? t("Student")}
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
            <Link href="/student" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-[12px] font-bold text-white">
                A+
              </span>
              <span>
                <span className="block text-[14px] font-semibold leading-tight text-[#0f172a]">
                  AcademiA+
                </span>
                <span className="block max-w-[190px] truncate text-[10.5px] text-[#64748b]">
                  {profile.university}
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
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
          <p className="mt-2 text-[10.5px] text-[#8a94a3]">
            <ChinaClock />
          </p>
        </header>
        <nav
          className="flex gap-1.5 overflow-x-auto border-b border-[#e5e7eb] bg-white px-3 py-2.5"
          aria-label="Student modules"
        >
          {studentLinks.map((link) => (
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
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[#64748b]">
              {subtitle}
            </p>
          </div>
          <div className="hidden text-right lg:block">
            <div className="mb-2 flex justify-end">
              <LanguageSwitcher />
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
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#64748b]">
                {t(
                  "AcademiA+ is one login for the whole student day: attendance, routine, notices, leave documents, quizzes, results, a campus map and EMA — built by five Software Engineering students at Zhengzhou University. Results and coordinates are never invented; they appear when the university supplies them.",
                )}
              </p>
            </div>
            <LanguageSwitcher />
          </div>
        </footer>
      </main>
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#d5dae1] bg-[#f8fafc] px-5 py-8 text-center">
      <p className="text-[13px] font-medium text-[#334155]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed text-[#64748b]">
        {children}
      </p>
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  className = "",
  bodyClassName = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-[#e5e7eb] bg-white p-5 ${className}`}
    >
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-[#1e293b]">{title}</h2>
          {action}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "good" | "warn" | "bad" | "info";
  children: ReactNode;
}) {
  const tones = {
    neutral: "border-[#e5e7eb] bg-[#f5f7fa] text-[#64748b]",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    bad: "border-red-200 bg-red-50 text-red-700",
    info: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
