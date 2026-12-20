import { redirect } from "next/navigation";
import { SplashHero } from "@/components/SplashHero";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getSessionProfile } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

/**
 * The welcome screen — layer zero.
 *
 * The name opens the sign-in. Nothing else sits on this page: the product
 * explains itself after sign-in, through the ⓘ notes next to each feature.
 */
export default async function WelcomePage() {
  const { user, profile } = await getSessionProfile();

  if (user) redirect(profile ? `/${profile.role}` : "/no-profile");

  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  return (
    <main className="relative overflow-hidden bg-[#04162e] text-white">
      <div className="absolute right-4 top-4 z-30 sm:right-6 sm:top-6">
        <LanguageSwitcher tone="dark" />
      </div>

      <SplashHero />
    </main>
  );
}
