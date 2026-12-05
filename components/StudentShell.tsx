import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { ZZU_UNIVERSITY } from "@/lib/zzu-data";

const icons: Record<string, string> = {
  "/student": "M3 12l9-9 9 9M5 10v10h14V10",
  "/student/attendance": "M9 11l3 3L22 4M21 12v7H3V5h13",
  "/student/routine": "M8 2v4M16 2v4M3 10h18M5 4h14v17H5z",
  "/student/notices": "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4",
  "/student/leave": "M14 2H6v20h12V6zM14 2v4h4M9 13h6M9 17h4",
  "/student/quiz": "M9 11l3 3L22 4M21 12v7H3V5h13",
  "/student/ema": "M21 15a4 4 0 01-4 4H8l-5 3V7a4 4 0 014-4h10a4 4 0 014 4z",
  "/student/results": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "/student/course-plan":
    "M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5z",
  "/student/map": "M9 20l-6-3V4l6 3 6-3 6 3v13l-6-3-6 3M9 7v13M15 4v13",
  "/student/notifications":
    "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4",
};

export const studentLinks = [
  { href: "/student", label: "Today" },
  { href: "/student/attendance", label: "Attendance" },
  { href: "/student/routine", label: "Routine" },
  { href: "/student/notices", label: "Notices" },
  { href: "/student/leave", label: "Leave & documents" },
  { href: "/student/quiz", label: "Quiz & exam" },
  { href: "/student/ema", label: "EMA support" },
  { href: "/student/results", label: "Results" },
  { href: "/student/course-plan", label: "Course plan" },
  { href: "/student/map", label: "Campus map" },
  { href: "/student/notifications", label: "Alerts" },
] as const;

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
    >
      <path d={path} />
    </svg>
  );
}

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
    <div className="min-h-screen bg-[#f4f6fb] lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden flex-col bg-[#0a2c56] px-4 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/student" className="flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-[#0b4a8f]">
            A+
          </span>
          <span>
            <span className="block text-sm font-semibold">AcademiA+</span>
            <span className="block text-[11px] text-white/60">
              Student portal
            </span>
          </span>
        </Link>

        <p className="mt-6 rounded-xl bg-white/5 px-3 py-2 text-[11px] leading-snug text-white/60">
          {profile.university ?? "University"}
        </p>

        {profile.university === ZZU_UNIVERSITY ? (
          <Link
            href="/student/map"
            className="group mt-3 block overflow-hidden rounded-xl border border-white/10 bg-white/5 transition hover:border-white/30"
          >
            <Image
              src="/universities/zzu-map-thumb.webp"
              alt="Zhengzhou University campus map from OpenStreetMap"
              width={440}
              height={288}
              className="h-24 w-full object-cover opacity-90 transition group-hover:opacity-100"
            />
            <span className="flex items-center justify-between px-3 py-2 text-[11px] text-white/75">
              University map
              <span aria-hidden>→</span>
            </span>
          </Link>
        ) : null}

        <nav
          className="mt-5 flex-1 space-y-1 overflow-y-auto"
          aria-label="Student modules"
        >
          {studentLinks.map((link) => {
            const active = current === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-white font-semibold text-[#0b4a8f] shadow-sm"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon path={icons[link.href]} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-4 border-t border-white/10 pt-4">
          <p className="truncate px-2 text-sm font-medium">
            {profile.full_name}
          </p>
          <p className="px-2 text-[11px] text-white/50">
            {profile.student_no ?? "Student"}
          </p>
          <div className="mt-3 flex items-center gap-2 px-2">
            <Link
              href="/account/password"
              className="text-[11px] text-white/60 underline"
            >
              Password
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="text-[11px] text-white/60 underline"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile header + nav */}
      <div className="lg:hidden">
        <header className="flex items-center justify-between bg-[#0a2c56] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-xs font-bold text-[#0b4a8f]">
              A+
            </span>
            <div>
              <p className="text-sm font-semibold">AcademiA+</p>
              <p className="text-[10px] text-white/60">{profile.university}</p>
            </div>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg border border-white/20 px-3 py-1 text-xs"
            >
              Sign out
            </button>
          </form>
        </header>
        <nav
          className="flex gap-2 overflow-x-auto bg-[#0a2c56] px-4 pb-3"
          aria-label="Student modules"
        >
          {studentLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${
                current === link.href
                  ? "bg-white font-semibold text-[#0b4a8f]"
                  : "bg-white/10 text-white/75"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          <div className="hidden text-right lg:block">
            <p className="text-sm font-medium text-slate-800">
              {profile.full_name}
            </p>
            <Link
              href="/account/password"
              className="text-xs text-slate-500 underline"
            >
              Change password
            </Link>
          </div>
        </div>
        {children}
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
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-8 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        {children}
      </p>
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
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      {title ? (
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          {title}
        </h2>
      ) : null}
      <div className={title ? "mt-3" : ""}>{children}</div>
    </section>
  );
}
