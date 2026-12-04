import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthBrandPanel } from "@/components/AuthBrandPanel";
import { AuthSteps } from "@/components/AuthSteps";
import { getSessionProfile } from "@/lib/auth";
import { universities } from "@/lib/universities";

/**
 * Layer one of three: which university are you from?
 *
 * Nothing is signed in yet. The choice is carried forward in the address
 * (/login?u=zzu) so the next layer knows which email domain to demand, and a
 * reload or a shared link keeps working without server state.
 */
export default async function ChooseUniversityPage() {
  const { user, profile } = await getSessionProfile();

  // Already signed in: no reason to show the door again.
  if (user) redirect(profile ? `/${profile.role}` : "/no-profile");

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <AuthBrandPanel />

      <section className="flex min-h-screen items-center justify-center px-4 py-10 lg:min-h-0">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b4a8f] text-xl font-bold text-white">
              A+
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">AcademiA+</h1>
            <p className="mt-1 text-sm text-slate-600">
              Smart Campus Student Support System
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <AuthSteps current={1} />

            <h2 className="mt-4 text-lg font-medium">Choose your university</h2>
            <p className="mt-1 text-sm text-slate-600">
              Your university decides which email address you can sign in with.
              Pick the wrong one and the address will be refused.
            </p>

            <ul className="mt-5 space-y-3">
              {universities.map((university) =>
                university.status === "live" ? (
                  <li key={university.slug}>
                    <Link
                      href={`/login?u=${university.slug}`}
                      className="group flex items-center gap-4 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-[#0b4a8f] hover:bg-[#0b4a8f]/5"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0b4a8f]/10 text-xs font-bold text-[#0b4a8f]">
                        {university.shortName}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-slate-900">
                          {university.name}
                        </span>
                        <span className="block truncate text-xs text-slate-500">
                          {university.city} ·{" "}
                          {university.domains.map((d) => `@${d}`).join(", ")}
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0b4a8f]"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ) : null,
              )}

              <li>
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3">
                  <p className="text-sm font-medium text-slate-700">
                    Another university?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    A university is one entry in{" "}
                    <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
                      lib/universities.ts
                    </code>{" "}
                    with its own email domain. This deployment has accounts for
                    Zhengzhou University only.
                  </p>
                </div>
              </li>
            </ul>

            <p className="mt-5 text-xs text-slate-500">
              Accounts are created by each university&apos;s administrator.
              There is no public sign-up.
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Staff and administrators sign in here too — the role comes next.
          </p>
        </div>
      </section>
    </main>
  );
}
