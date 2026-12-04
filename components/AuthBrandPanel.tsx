import { CampusSlideshow } from "@/components/CampusSlideshow";
import { campusImages } from "@/lib/campus-images";

/**
 * The left-hand panel shared by every sign-in step.
 *
 * Deliberately university-neutral: the university is chosen on the right, so
 * printing one university's name here would contradict the page it sits next
 * to. The copy is aimed at the student who is the main user — a faculty member
 * or an administrator reading it loses nothing.
 */
export function AuthBrandPanel() {
  return (
    <section className="relative hidden overflow-hidden bg-[#0b4a8f] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
      <CampusSlideshow images={campusImages()} />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-base font-bold text-[#0b4a8f]">
            A+
          </div>
          <div>
            <p className="text-lg font-semibold leading-tight">AcademiA+</p>
            <p className="text-xs text-white/70">
              Smart Campus Student Support System
            </p>
          </div>
        </div>

        <h1 className="mt-14 max-w-md text-3xl font-semibold leading-snug tracking-tight">
          One campus, one record — attendance, notices and answers in a single
          place.
        </h1>

        <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80">
          You should not have to message three classmates to find out whether a
          class was marked. Your attendance, your notices, your leave request
          and your questions live in one account, and you can open it from your
          phone at midnight.
        </p>
      </div>

      <p className="relative text-xs text-white/55">
        75 % attendance threshold · three roles · EMA assistant
      </p>
    </section>
  );
}
