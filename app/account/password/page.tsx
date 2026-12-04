import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { PasswordForm } from "./PasswordForm";

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; done?: string }>;
}) {
  const { error, done } = await searchParams;

  // Every role may change their own password, so this page asks only that
  // somebody is signed in with a profile.
  const { user, profile } = await getSessionProfile();

  if (!user) redirect("/login?next=/account/password");
  if (!profile) redirect("/no-profile");

  return (
    <DashboardShell
      profile={profile}
      title="Change password"
      subtitle="Set a password that meets the university policy."
    >
      {error ? (
        <p
          role="alert"
          className="mb-4 max-w-md rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      {done ? (
        <p className="mb-4 max-w-md rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Password changed. Use the new password the next time you sign in.
        </p>
      ) : null}

      <PasswordForm email={user.email ?? "your account"} />
    </DashboardShell>
  );
}
