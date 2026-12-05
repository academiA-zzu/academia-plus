import { redirect } from "next/navigation";
import { SplashHero } from "@/components/SplashHero";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getSessionProfile } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

/**
 * The welcome screen — layer zero.
 *
 * The name opens the sign-in. Below it, a short public explanation of what
 * AcademiA+ is, so someone arriving from a shared link understands the system
 * before choosing a university.
 */
export default async function WelcomePage() {
  const { user, profile } = await getSessionProfile();

  if (user) redirect(profile ? `/${profile.role}` : "/no-profile");

  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const benefits = [
    {
      title: t("Attendance you can trust"),
      body: t(
        "A rotating class code, a classroom geofence and a review flag when something looks wrong. Students mark in seconds; teachers keep the final decision.",
      ),
    },
    {
      title: t("The whole student day"),
      body: t(
        "Weekly routine, next-class countdown, 30-minute reminders, notices, PDF leave forms, quizzes, results and the campus map — in one login.",
      ),
    },
    {
      title: t("EMA, a real assistant"),
      body: t(
        "Ask in plain language. EMA answers from your own record and the official university timetable, and says when it does not know instead of guessing.",
      ),
    },
  ];

  return (
    <main className="relative bg-[#0b4a8f] text-white">
      <div className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6">
        <LanguageSwitcher tone="dark" />
      </div>

      <SplashHero />

      <section
        id="about"
        className="border-t border-white/10 px-6 py-16 sm:px-10"
      >
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/50">
            {t("About AcademiA+")}
          </p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">
            {t(
              "One smart campus system for students, faculty and administrators.",
            )}
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/70 sm:text-base">
            {t(
              "AcademiA+ is a Smart Campus Student Support System. It brings attendance, class routines, notices, leave documents, quizzes, results, campus maps and AI support into one place, so a student does not need five different apps to get through a university day.",
            )}
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {benefits.map((benefit) => (
              <article
                key={benefit.title}
                className="rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur"
              >
                <h3 className="text-base font-semibold">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">
                  {benefit.body}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-10 rounded-2xl border border-white/15 bg-white/5 p-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/50">
              {t("Our goal")}
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75 sm:text-base">
              {t(
                "To make campus work simpler and more honest: less proxy attendance, fewer lost notices, faster leave decisions, and a clear record for every student. Built by a five-member Software Engineering team at Zhengzhou University, designed to work for more than one university.",
              )}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
