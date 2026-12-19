import { redirect } from "next/navigation";
import { SignInFlow } from "@/components/SignInFlow";
import { getSessionProfile } from "@/lib/auth";
import { campusImages } from "@/lib/campus-images";
import { universities } from "@/lib/universities";

type Search = {
  u?: string;
  role?: string;
  school?: string;
  error?: string;
  reason?: string;
  next?: string;
};

/**
 * The sign-in screen: university on the left, role and credentials on the
 * right. One route, because all three layers are visible at once and the
 * answers live in the address (?u=zzu&role=student), so a reload or a pasted
 * link returns to the same step.
 *
 * The welcome screen at "/" is the door to this page, not part of it.
 */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { u, role, school, error, reason, next } = await searchParams;

  const { user, profile } = await getSessionProfile();

  // Already signed in: no reason to show the door again.
  if (user) redirect(profile ? `/${profile.role}` : "/no-profile");

  return (
    <SignInFlow
      universities={universities}
      images={campusImages()}
      initialUniversity={u ?? null}
      initialRole={role ?? null}
      initialSchool={school ?? null}
      initialError={
        reason === "offline"
          ? "Your session ended because the internet connection was lost. Sign in again to continue."
          : reason === "revoked"
            ? "An administrator ended your previous sessions. Sign in again to continue."
            : reason === "disabled"
              ? "This account has been disabled. Contact your administrator if you think this is a mistake."
              : (error ?? null)
      }
      next={next ?? null}
    />
  );
}
