import Link from "next/link";
import { findUniversity } from "@/lib/universities";
import { sendCode, verifyCode } from "./actions";

export default async function PhoneLoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    step?: string;
    phone?: string;
    error?: string;
    u?: string;
  }>;
}) {
  const { step, phone = "", error, u = "" } = await searchParams;
  const waitingForCode = step === "code" && phone.length > 0;
  const university = findUniversity(u);

  // Back to the credential step of the same university, or to layer one.
  const emailInstead = university
    ? `/login?u=${university.slug}&role=student`
    : "/login";

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b4a8f] text-xl font-bold text-white">
            A+
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">AcademiA+</h1>
          <p className="mt-1 text-sm text-slate-600">
            {university
              ? university.name
              : "Smart Campus Student Support System"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-medium">
            {waitingForCode ? "Enter the code" : "Sign in with a phone number"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {waitingForCode
              ? `We sent a code to ${phone}. It expires in a few minutes.`
              : "A one-time code is sent by SMS. The number must already belong to an account."}
          </p>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            >
              {error}
            </p>
          ) : null}

          {waitingForCode ? (
            <form action={verifyCode} className="mt-5">
              <input type="hidden" name="university" value={u} />
              <input type="hidden" name="phone" value={phone} />
              <label className="block text-sm font-medium" htmlFor="token">
                Code from the message
              </label>
              <input
                id="token"
                name="token"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-lg tracking-[0.4em] outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
              />
              <button
                type="submit"
                className="mt-5 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72]"
              >
                Verify and sign in
              </button>
              <Link
                href={u ? `/login/phone?u=${u}` : "/login/phone"}
                className="mt-3 block text-center text-xs text-slate-500 underline"
              >
                Use a different number
              </Link>
            </form>
          ) : (
            <form action={sendCode} className="mt-5">
              <input type="hidden" name="university" value={u} />
              <label className="block text-sm font-medium" htmlFor="phone">
                Phone number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                placeholder="+8613800138000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
              />
              <p className="mt-1 text-xs text-slate-500">
                Include the country code. Chinese numbers start with +86.
              </p>
              <button
                type="submit"
                className="mt-5 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72]"
              >
                Send me a code
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href={emailInstead} className="underline hover:text-slate-700">
            Sign in with email and password instead
          </Link>
        </p>
      </div>
    </main>
  );
}
