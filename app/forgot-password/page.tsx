import Link from "next/link";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fa] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-sm">
        <p dir="ltr" className="text-[13px] font-semibold text-[#1d4ed8]">
          AcademiA+
        </p>
        <h1 className="mt-2 text-[22px] font-semibold text-[#0f172a]">
          Reset your password
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#475569]">
          Enter the email address registered by your university. Supabase Auth
          sends the reset link to that real address — never to a different one.
        </p>
        <ForgotPasswordForm />
        <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
          The link works once and expires after 30 minutes. Email delivery uses
          the university&apos;s configured mail provider.
        </p>
        <Link
          href="/signin"
          className="mt-4 inline-block text-[12px] font-medium text-[#1d4ed8] underline"
        >
          Back to Sign in / Log in
        </Link>
      </div>
    </main>
  );
}
