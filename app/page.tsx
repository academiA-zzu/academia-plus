import { redirect } from "next/navigation";
import { SplashWordmark } from "@/components/SplashWordmark";
import { getSessionProfile } from "@/lib/auth";

const benefits = [
  {
    title: "Attendance you can trust",
    body: "A rotating class code, a classroom geofence and a review flag when something looks wrong. Students mark in seconds; teachers keep the final decision.",
  },
  {
    title: "The whole student day",
    body: "Weekly routine, next-class countdown, 30-minute reminders, notices, PDF leave forms, quizzes, results and the campus map — in one login.",
  },
  {
    title: "EMA, a real assistant",
    body: "Ask in plain language. EMA answers from your own record and the official university timetable, and says when it does not know instead of guessing.",
  },
];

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

  return (
    <main className="bg-[#0b4a8f] text-white">
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-6">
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
      </section>

      <section id="about" className="border-t border-white/10 px-6 py-16 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-white/50">
            About AcademiA+
          </p>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight sm:text-4xl">
            One smart campus system for students, faculty and administrators.
          </h2>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/70 sm:text-base">
            AcademiA+ is a Smart Campus Student Support System. It brings
            attendance, class routines, notices, leave documents, quizzes,
            results, campus maps and AI support into one place, so a student
            does not need five different apps to get through a university day.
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
              Our goal
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/75 sm:text-base">
              To make campus work simpler and more honest: less proxy
              attendance, fewer lost notices, faster leave decisions, and a
              clear record for every student. Built by a five-member Software
              Engineering team at Zhengzhou University, designed to work for
              more than one university.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
