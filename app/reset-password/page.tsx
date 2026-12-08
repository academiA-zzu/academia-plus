import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./ResetPasswordForm";

/**
 * The Auth email lands here with a one-time `code`.
 *
 * The exchange has to happen in a Route Handler (./confirm) because a Server
 * Component cannot write the recovery cookies; doing it here leaves the form
 * looking signed out. Old-style links that carry `token_hash` are forwarded to
 * the same place.
 */
/**
 * Auth errors are written for developers. These three cover what a student can
 * actually do something about.
 */
function plainError(raw: string) {
  const message = raw.replace(/\+/g, " ");
  if (/code verifier|different browser|storage was cleared/i.test(message)) {
    return "Open this link in the same browser where you asked for the reset. If you asked on your phone, read the email on your phone. Or request a fresh link below.";
  }
  if (/expired|invalid|already/i.test(message)) {
    return "This reset link has expired or was already used. Reset links work once and last 30 minutes — request a fresh one below.";
  }
  return message;
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    token_hash?: string;
    type?: string;
    error?: string;
    error_description?: string;
  }>;
}) {
  const { code, token_hash, type, error, error_description } =
    await searchParams;

  if (code)
    redirect(`/reset-password/confirm?code=${encodeURIComponent(code)}`);
  if (token_hash) {
    redirect(
      `/reset-password/confirm?token_hash=${encodeURIComponent(token_hash)}&type=${encodeURIComponent(type ?? "recovery")}`,
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const problem = error_description ?? error;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f7fa] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-6 shadow-sm">
        <p dir="ltr" className="text-[13px] font-semibold text-[#1d4ed8]">
          AcademiA+
        </p>
        <h1 className="mt-2 text-[22px] font-semibold text-[#0f172a]">
          Choose a new password
        </h1>
        {problem ? (
          <div className="mt-4">
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
              {plainError(problem)}
            </p>
            <Link
              href="/forgot-password"
              className="mt-3 inline-block text-[12px] font-medium text-[#1d4ed8] underline"
            >
              Request a new link
            </Link>
          </div>
        ) : user ? (
          <>
            <p className="mt-1.5 text-[12px] text-[#475569]">
              Signed in as {user.email}. The new password replaces the old one
              immediately.
            </p>
            <ResetPasswordForm />
          </>
        ) : (
          <div className="mt-4">
            <p className="text-[13px] leading-relaxed text-[#475569]">
              Open the reset link from your email first. It is valid for 30
              minutes and can be used once. If it has expired, request a new
              one.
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
