import Link from "next/link";
import { signIn } from "./actions";

const roles = [
  { name: "Student", line: "Attendance, notices, leave, EMA" },
  { name: "Faculty", line: "Sessions, notices, approvals" },
  { name: "Administrator", line: "People, classes, audit trail" },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel. Hidden on a phone, where the form must come first. */}
      <section className="relative hidden overflow-hidden bg-[#0b4a8f] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 12%, rgba(255,255,255,0.28), transparent 42%), radial-gradient(circle at 82% 78%, rgba(255,255,255,0.18), transparent 46%), radial-gradient(circle at 60% 30%, rgba(255,255,255,0.10), transparent 38%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-base font-bold text-[#0b4a8f]">
              A+
            </div>
            <div>
              <p className="text-lg font-semibold leading-tight">AcademiA+</p>
              <p className="text-xs text-white/70">Zhengzhou University</p>
            </div>
          </div>

          <h1 className="mt-14 max-w-md text-3xl font-semibold leading-snug tracking-tight">
            One campus, one record — attendance, notices and answers in a single
            place.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
            Built for a class of seventy students, where a paper sheet and a chat
            group were doing the work of a system.
          </p>

          <ul className="mt-10 space-y-3">
            {roles.map((r) => (
              <li key={r.name} className="flex items-start gap-3">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-white/70" />
                <span>
                  <span className="text-sm font-medium">{r.name}</span>
                  <span className="block text-xs text-white/65">{r.line}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/55">
          75 % attendance threshold · three roles · EMA assistant
        </p>
      </section>

      {/* Form panel */}
      <section className="flex min-h-screen items-center justify-center px-4 py-10 lg:min-h-0">
        <div className="w-full max-w-sm">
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
            <h2 className="text-lg font-medium">Sign in</h2>
            <p className="mt-1 text-sm text-slate-600">
              One form for students, faculty and administrators — the account
              decides where you land.
            </p>

            {error ? (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            ) : null}

            <form action={signIn}>
              <label className="mt-5 block text-sm font-medium" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                placeholder="Enter your email address"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
              />

              <label className="mt-4 block text-sm font-medium" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
              />

              <button
                type="submit"
                className="mt-6 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72]"
              >
                Sign in
              </button>

              <div className="mt-3 text-left">
                <Link
                  href="/login/phone"
                  className="text-xs text-slate-600 underline hover:text-slate-900"
                >
                  Sign in with a phone number (SMS code)
                </Link>
              </div>

              <p className="mt-3 text-center text-xs text-slate-500">
                Accounts are created by the administrator. There is no public
                sign-up.
              </p>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            <Link href="/" className="underline hover:text-slate-700">
              Back to start
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
