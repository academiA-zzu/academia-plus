import Link from "next/link";
import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b4a8f] text-xl font-bold text-white">
            A+
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">AcademiA+</h1>
          <p className="mt-1 text-sm text-slate-600">
            Smart Campus Student Support System
          </p>
        </div>

        <form
          action={signIn}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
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

        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/" className="underline hover:text-slate-700">
            Back to start
          </Link>
        </p>
      </div>
    </main>
  );
}
