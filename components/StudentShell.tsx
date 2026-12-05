import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import type { Profile } from "@/lib/auth";
import { ZZU_UNIVERSITY } from "@/lib/zzu-data";
import { ChinaClock } from "@/components/ChinaClock";

const icons: Record<string, string> = {
  "/student": "M4 10.5 12 4l8 6.5M6 9.5V20h12V9.5M10 20v-5h4v5",
  "/student/attendance":
    "M9 12.5l2 2 4-4.5M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  "/student/routine":
    "M7 3v3M17 3v3M4 9h16M5 5h14v15H5zM8 13h2M14 13h2M8 17h2M14 17h2",
  "/student/notices":
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  "/student/leave":
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
  "/student/quiz":
    "M9 12l2 2 4-4M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  "/student/ema":
    "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4zM8 9h8M8 12.5h5",
  "/student/results": "M4 20V11M10 20V4M16 20v-6M22 20H2",
  "/student/course-plan":
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
  "/student/map": "M9 21l-6-3V4l6 3 6-3 6 3v14l-6-3-6 3M9 7v14M15 4v14",
  "/student/notifications":
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
};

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

export function NavIcon({
  path,
  className = "h-[18px] w-[18px]",
}: {
  path: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
    >
      <path d={path} />
    </svg>
  );
}

export function moduleIcon(href: string) {
  return icons[href] ?? icons["/student"];
}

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
 * The student shell. A printed-prospectus feel: deep navy spine, warm paper
 * page, serif titles. All eleven modules live in three labelled groups so the
 * navigation reads like a course handbook instead of a list of buttons.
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
  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#14253d] lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop spine */}
      <aside className="relative hidden flex-col overflow-hidden bg-[#082642] px-4 pb-5 pt-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(120%_100%_at_20%_0%,rgba(176,132,44,0.28),transparent_62%)]"
        />
        <Link
          href="/student"
          className="relative flex items-center gap-3 px-1.5"
        >
          <span className="display flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#f7f5f0] text-[17px] font-semibold text-[#082642] shadow-[0_6px_18px_-8px_rgba(0,0,0,0.6)]">
            A+
          </span>
          <span className="leading-tight">
            <span className="display block text-[17px] font-semibold tracking-tight">
              AcademiA+
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-white/45">
              Student portal
            </span>
          </span>
        </Link>

        <div className="relative mt-6 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">
            Enrolled at
          </p>
          <p className="mt-0.5 truncate text-[12.5px] leading-snug text-white/85">
            {profile.university ?? "University"}
          </p>
        </div>

        {profile.university === ZZU_UNIVERSITY ? (
          <Link
            href="/student/map"
            className="group relative mt-3 block overflow-hidden rounded-xl border border-white/10 transition hover:border-[#b0842c]/70"
          >
            <Image
              src="/universities/zzu-map-thumb.webp"
              alt="Zhengzhou University campus map from OpenStreetMap"
              width={440}
              height={288}
              className="h-[86px] w-full object-cover opacity-80 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#082642] to-transparent px-3 pb-1.5 pt-6 text-[11px] text-white/80">
              Campus map
              <span
                aria-hidden
                className="transition group-hover:translate-x-0.5"
              >
                →
              </span>
            </span>
          </Link>
        ) : null}

        <nav
          className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1"
          aria-label="Student modules"
        >
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                {group.label}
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
                        className={`group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] transition ${
                          active
                            ? "bg-white/[0.09] font-medium text-white"
                            : "text-white/60 hover:bg-white/[0.05] hover:text-white/90"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-[#d0a44a] transition-opacity ${
                            active ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <span
                          className={
                            active ? "text-[#e0bd74]" : "text-white/45"
                          }
                        >
                          <NavIcon path={icons[href]} />
                        </span>
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5 px-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#b0842c]/20 text-[11px] font-semibold text-[#e6c88c]">
              {initials(profile.full_name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium leading-tight">
                {profile.full_name}
              </p>
              <p className="tabular text-[10.5px] text-white/40">
                {profile.student_no ?? "Student"}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 px-1 text-[11px]">
            <Link
              href="/account/password"
              className="text-white/45 transition hover:text-white/80"
            >
              Password
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="text-white/45 transition hover:text-white/80"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile masthead */}
      <div className="lg:hidden">
        <header className="bg-[#082642] px-4 pb-3 pt-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <Link href="/student" className="flex items-center gap-2.5">
              <span className="display flex h-9 w-9 items-center justify-center rounded-xl bg-[#f7f5f0] text-sm font-semibold text-[#082642]">
                A+
              </span>
              <span>
                <span className="display block text-[15px] font-semibold leading-tight">
                  AcademiA+
                </span>
                <span className="block max-w-[190px] truncate text-[10px] text-white/50">
                  {profile.university}
                </span>
              </span>
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg border border-white/20 px-2.5 py-1 text-[11px] text-white/80"
              >
                Sign out
              </button>
            </form>
          </div>
          <p className="mt-2.5 text-[10.5px] text-white/40">
            <ChinaClock />
          </p>
        </header>
        <nav
          className="flex gap-1.5 overflow-x-auto bg-[#082642] px-3 pb-3"
          aria-label="Student modules"
        >
          {studentLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current === link.href ? "page" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] transition ${
                current === link.href
                  ? "bg-[#f7f5f0] font-medium text-[#082642]"
                  : "bg-white/[0.07] text-white/65"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e6e1d6] pb-5 lg:mb-8">
          <div>
            <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#b0842c]">
              Student portal
              <span className="h-px w-6 bg-[#d8c9a4]" />
              <span className="font-medium normal-case tracking-normal text-[#8a8172] lg:hidden">
                {profile.full_name}
              </span>
            </p>
            <h1 className="display mt-2 text-[26px] font-semibold leading-tight text-[#14253d] sm:text-[32px]">
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[#66707d]">
              {subtitle}
            </p>
          </div>
          <div className="hidden text-right lg:block">
            <p className="text-[11.5px] text-[#8a8172]">
              <ChinaClock />
            </p>
            <p className="mt-1 text-[12px] font-medium text-[#3d4a5c]">
              {profile.full_name}
            </p>
            <Link
              href="/account/password"
              className="text-[11px] text-[#8a8172] underline decoration-[#d8cdb6] underline-offset-2 hover:text-[#0b3f73]"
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
    <div className="rounded-xl border border-dashed border-[#d9d3c5] bg-[#faf8f3] px-5 py-8 text-center">
      <span
        aria-hidden
        className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#e2dac9] bg-white text-[#a99a7c]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="h-4 w-4"
        >
          <path d="M4 7h16M4 12h10M4 17h7" strokeLinecap="round" />
        </svg>
      </span>
      <p className="text-[13.5px] font-medium text-[#3d4a5c]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[12px] leading-relaxed text-[#7b8492]">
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
      className={`rounded-[18px] border border-[#e6e1d6] bg-[#fffefb] p-5 shadow-[0_1px_2px_rgba(20,37,61,0.04),0_12px_28px_-24px_rgba(20,37,61,0.35)] ${className}`}
    >
      {title ? (
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <h2 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#8a8172]">
            {title}
          </h2>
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
    neutral: "border-[#e2ddd1] bg-[#f6f3ec] text-[#6b7280]",
    good: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    bad: "border-red-200 bg-red-50 text-red-700",
    info: "border-[#c9d8e8] bg-[#eef4fa] text-[#0b3f73]",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
