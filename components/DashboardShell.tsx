import { type ReactNode } from "react";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { roleLabel, type Profile } from "@/lib/auth";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SessionGuard } from "@/components/SessionGuard";

export function DashboardShell({
  profile,
  title,
  subtitle,
  children,
}: {
  profile: Profile;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="app-canvas min-h-screen text-[#0f172a]">
      <SessionGuard />
      <header className="sticky top-0 z-30 border-b border-[#e4e9f2] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href={`/${profile.role}`}
            className="flex min-w-0 items-center gap-3"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(29,78,216,0.9)]"
              dir="ltr"
            >
              A+
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[14.5px] font-semibold tracking-[-0.015em]">
                AcademiA+
              </span>
              <span className="block truncate text-[10.5px] text-[#64748b]">
                {profile.university ?? profile.department ?? "AcademiA+"}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[12.5px] font-semibold leading-tight text-[#1e293b]">
                {profile.full_name ?? "Unnamed"}
              </p>
              <p className="text-[10.5px] text-[#64748b]">
                {roleLabel[profile.role]}
                {profile.student_no ? ` · ${profile.student_no}` : ""}
                {profile.staff_no ? ` · ${profile.staff_no}` : ""}
              </p>
            </div>
            <LanguageSwitcher />
            <Link
              href="/account/password"
              className="hidden rounded-lg border border-[#e3e9f2] bg-white px-3 py-2 text-[11px] font-medium text-[#475569] transition hover:border-[#bfdbfe] hover:text-[#1d4ed8] md:inline-flex"
            >
              Change password
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg border border-[#dfe6f0] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#475569] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-[#fecaca] hover:bg-red-50 hover:text-red-700"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="app-main mx-auto max-w-5xl px-4 py-8 pb-24 sm:px-6">
        <header className="mb-6">
          <h1 className="display text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[30px]">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-[#5b6b82]">
            {subtitle}
          </p>
        </header>
        {children}
      </main>
    </div>
  );
}

export function ModuleCard({
  title,
  owner,
  description,
  status = "Not built yet",
}: {
  title: string;
  owner: string;
  description: string;
  status?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e3e8f1] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-28px_rgba(15,23,42,0.3)]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="shrink-0 rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]">
          {status}
        </span>
      </div>
      <p className="mt-2 text-sm text-[#475569]">{description}</p>
      <p className="mt-3 text-xs text-[#7b8aa0]">Owner: {owner}</p>
    </div>
  );
}
