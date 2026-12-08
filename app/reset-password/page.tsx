import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./ResetPasswordForm";

/** The Auth email lands here with a one-time `code`, exchanged for a session. */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f7fa] px-4">
          <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6">
            <h1 className="text-[20px] font-semibold text-[#0f172a]">
              This reset link is no longer valid
            </h1>
            <p className="mt-2 text-[13px] text-[#475569]">{error.message}</p>
            <Link
              href="/forgot-password"
              className="mt-4 inline-block text-[12px] font-medium text-[#1d4ed8] underline"
            >
              Request a new link
            </Link>
          </div>
        </main>
      );
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fa] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-sm">
        <p dir="ltr" className="text-[13px] font-semibold text-[#1d4ed8]">
          AcademiA+
        </p>
        <h1 className="mt-2 text-[22px] font-semibold text-[#0f172a]">
          Choose a new password
        </h1>
        {user ? (
          <ResetPasswordForm />
        ) : (
          <div className="mt-4">
            <p className="text-[13px] leading-relaxed text-[#475569]">
              Open the reset link from your email first. If it has expired,
              request a new one.
            </p>
            <Link
              href="/forgot-password"
              className="mt-3 inline-block text-[12px] font-medium text-[#1d4ed8] underline"
            >
              Request a reset link
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
