import { type ReactNode } from "react";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { roleLabel, type Profile } from "@/lib/auth";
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
    <div className="min-h-screen">
      <SessionGuard />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0b4a8f] text-sm font-bold text-white">
              A+
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">AcademiA+</p>
              <p className="text-xs text-slate-500">
                {profile.university ?? profile.department ?? "AcademiA+"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight">
                {profile.full_name ?? "Unnamed"}
              </p>
              <p className="text-xs text-slate-500">
                {roleLabel[profile.role]}
                {profile.student_no ? ` · ${profile.student_no}` : ""}
                {profile.staff_no ? ` · ${profile.staff_no}` : ""}
              </p>
            </div>
            <Link
              href="/account/password"
              className="text-xs text-slate-500 underline hover:text-slate-800"
            >
              Change password
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        <div className="mt-6">{children}</div>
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
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          {status}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      <p className="mt-3 text-xs text-slate-400">Owner: {owner}</p>
    </div>
  );
}
