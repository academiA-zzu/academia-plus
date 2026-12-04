import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import type { Profile } from "@/lib/auth";

export const studentLinks = [
  { href: "/student", label: "Today" },
  { href: "/student/attendance", label: "Attendance" },
  { href: "/student/routine", label: "Routine" },
  { href: "/student/notices", label: "Notices" },
  { href: "/student/leave", label: "Leave" },
  { href: "/student/quiz", label: "Quiz & exam" },
  { href: "/student/ema", label: "EMA" },
  { href: "/student/results", label: "Results" },
  { href: "/student/course-plan", label: "Course plan" },
  { href: "/student/map", label: "Campus map" },
  { href: "/student/notifications", label: "Alerts" },
] as const;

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
  return (
    <DashboardShell profile={profile} title={title} subtitle={subtitle}>
      <nav
        aria-label="Student modules"
        className="mb-6 flex gap-2 overflow-x-auto pb-2"
      >
        {studentLinks.map((link) => {
          const active = current === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-[#0b4a8f] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-[#0b4a8f] hover:text-[#0b4a8f]"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </DashboardShell>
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
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{children}</p>
    </div>
  );
}

export function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}
    >
      {title ? (
        <h2 className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {title}
        </h2>
      ) : null}
      <div className={title ? "mt-3" : ""}>{children}</div>
    </section>
  );
}
