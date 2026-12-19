import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { PasswordForm } from "./PasswordForm";

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; done?: string; required?: string }>;
}) {
  const { error, done, required } = await searchParams;

  // Every role may change their own password, so this page asks only that
  // somebody is signed in with a profile.
  const { user, profile } = await getSessionProfile();

  if (!user) redirect("/login?next=/account/password");
  if (!profile) redirect("/no-profile");

  const mustChange =
    required === "1" || Boolean(profile.must_change_password);

  return (
    <DashboardShell
      profile={profile}
      title="Change password"
      subtitle="Set a password that meets the university policy."
    >
      {mustChange && !done ? (
        <div className="mb-4 max-w-md rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-relaxed text-amber-900">
          An administrator requires you to choose a new password before you
          continue. Pick one that meets all four rules below.
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mb-4 max-w-md rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      {done ? (
        <div className="mb-4 max-w-md rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <p>Password changed. Use the new password the next time you sign in.</p>
          <Link
            href={`/${profile.role}`}
            className="mt-1.5 inline-block font-medium text-emerald-900 underline"
          >
            Continue to your dashboard
          </Link>
        </div>
      ) : null}

      <PasswordForm email={user.email ?? "your account"} />
    </DashboardShell>
  );
}
