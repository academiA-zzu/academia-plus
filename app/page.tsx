import { redirect } from "next/navigation";
import { SplashWordmark } from "@/components/SplashWordmark";
import { getSessionProfile } from "@/lib/auth";

/**
 * The welcome screen — layer zero.
 *
 * Nothing but the name. Clicking it opens the sign-in at /signin, which keeps
 * the picker, the role and the credentials in one place. A signed-in person
 * never sees this: they go straight to their dashboard.
 */
export default async function WelcomePage() {
  const { user, profile } = await getSessionProfile();

  if (user) redirect(profile ? `/${profile.role}` : "/no-profile");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b4a8f] px-6 text-white">
      {/* Same grid as the sign-in, so the two screens feel like one place. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-[130vmin] w-[130vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 42%, transparent 68%)",
        }}
      />

      <div className="relative">
        <SplashWordmark />
      </div>
    </main>
  );
}
