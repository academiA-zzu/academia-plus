"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { signIn } from "@/app/login/actions";
import { AuthSteps } from "@/components/AuthSteps";
import { CampusSlideshow } from "@/components/CampusSlideshow";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useT } from "@/components/LocaleProvider";
import type { University } from "@/lib/universities";
import { ZZU_SCHOOLS, findSchool } from "@/lib/zzu-schools";

/**
 * A university wordmark, drawn as a plain <img>.
 *
 * These files are already small and already compressed, and they are never
 * shown wider than 142 px, so the image optimiser had nothing to gain and
 * cost one extra request per row. When a few of those requests were left
 * hanging the chip stayed empty, which is what made five universities look
 * like they had no logo. A direct file request is a single hop.
 */
function Wordmark({ src, className }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="eager"
      decoding="async"
      className={className}
    />
  );
}

type Role = "student" | "faculty" | "admin";

const roleChoices: {
  role: Role;
  label: string;
  line: string;
}[] = [
  {
    role: "student",
    label: "Student",
    line: "Attendance, notices, leave requests, EMA answers",
  },
  {
    role: "faculty",
    label: "Faculty",
    line: "Sessions, rotating attendance codes, approvals",
  },
  {
    role: "admin",
    label: "Administrator",
    line: "People, classes, support and the audit trail",
  },
];

function RoleIcon({ role }: { role: Role }) {
  if (role === "student") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-[22px] w-[22px]" aria-hidden>
        <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z" strokeLinejoin="round" />
        <path d="M7 12v4.2c1.7 1.5 8.3 1.5 10 0V12M21 9.5v5" strokeLinecap="round" />
      </svg>
    );
  }
  if (role === "faculty") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-[22px] w-[22px]" aria-hidden>
        <rect x="3.5" y="4.5" width="17" height="11.5" rx="2" />
        <path d="M8 20h8M12 16v4M7.5 11l2.5-2 2.5 2 3.5-3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-[22px] w-[22px]" aria-hidden>
      <path d="M12 3.5 19 6v5.5c0 4-2.9 7.2-7 9-4.1-1.8-7-5-7-9V6l7-2.5Z" strokeLinejoin="round" />
      <path d="m9 12 2.2 2.2L15.5 10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const WELCOME_FEATURES = [
  {
    label: "Attendance",
    line: "Code, geofence, history",
    accent: "bg-[#ecfdf5] text-[#059669] ring-[#a7f3d0]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.2 12.4 2.6 2.6 5-5.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Class routine",
    line: "The week, room by room",
    accent: "bg-[#eef2ff] text-[#4f46e5] ring-[#c7d2fe]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "EMA support",
    line: "Ask about your record",
    accent: "bg-[#f5f3ff] text-[#7c3aed] ring-[#ddd6fe]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9 12 3.5Z" strokeLinejoin="round" />
        <path d="M18.5 16.5 19.3 19l2.5.8-2.5.8-.8 2.5-.8-2.5-2.5-.8 2.5-.8.8-2.5Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    label: "Campus map",
    line: "Find the classroom",
    accent: "bg-[#f0f9ff] text-[#0284c7] ring-[#bae6fd]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden>
        <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" strokeLinejoin="round" />
        <circle cx="12" cy="10.8" r="2.3" />
      </svg>
    ),
  },
] as const;

/**
 * The whole sign-in, on one screen.
 *
 * Left: search and pick a university. Right: pick a role, then give the email
 * address and password for that university. The three layers of the system are
 * visible at once instead of hidden behind three page loads, which is what a
 * visitor at a demo actually needs.
 *
 * The role buttons are a courtesy, not a permission: after sign-in the
 * dashboard comes from the role stored in the database, so a student who picks
 * "Administrator" still lands on /student.
 */
export function SignInFlow({
  universities,
  images,
  initialUniversity,
  initialRole,
  initialSchool = null,
  initialError,
  next,
}: {
  universities: University[];
  images: string[];
  initialUniversity: string | null;
  initialRole: string | null;
  initialSchool?: string | null;
  initialError: string | null;
  next: string | null;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(() =>
    universities.some((u) => u.slug === initialUniversity)
      ? initialUniversity
      : null,
  );
  const [role, setRole] = useState<Role | null>(() =>
    roleChoices.some((choice) => choice.role === initialRole)
      ? (initialRole as Role)
      : null,
  );
  const [school, setSchool] = useState<string | null>(initialSchool);
  const [error, setError] = useState<string | null>(initialError);

  const university = useMemo(
    () => universities.find((u) => u.slug === selected) ?? null,
    [universities, selected],
  );

  // ZZU publishes a school list, so its faculty name their school before the
  // password step. Other universities skip it rather than show a guessed list.
  const needsSchool = role === "faculty" && university?.slug === "zzu";
  const schoolPicked = findSchool(school);
  const stepLabels = needsSchool
    ? ["University", "Role", "School", "Sign in"]
    : ["University", "Role", "Sign in"];
  const stepNumber = !role
    ? 2
    : needsSchool && !schoolPicked
      ? 3
      : needsSchool
        ? 4
        : 3;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return universities;

    return universities.filter((u) =>
      [u.name, u.localName, u.city, ...u.domains]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [universities, query]);

  // Keep the address in step with the screen, so a reload returns here.
  useEffect(() => {
    const params = new URLSearchParams();
    if (selected) params.set("u", selected);
    if (selected && role) params.set("role", role);
    if (selected && role && school) params.set("school", school);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/signin?${qs}` : "/signin");
  }, [selected, role, school]);

  function choose(slug: string) {
    setSelected(slug);
    setRole(null);
    setSchool(null);
    setError(null);

    // On a phone the panel is below the list: bring it into view, calmly.
    if (window.matchMedia("(max-width: 767px)").matches) {
      window.setTimeout(() => {
        document
          .getElementById("signin-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f8fd] md:grid md:grid-cols-[1.05fr_1fr]">
      {/* ---------- Layer 1: which university ---------- */}
      <section className="relative flex flex-col overflow-hidden bg-[#061a38] px-5 py-7 text-white sm:px-7 md:h-screen md:px-9 md:py-9">
        <CampusSlideshow images={images} />
        <div
          aria-hidden
          className="signin-aurora signin-aurora-a pointer-events-none absolute -left-24 -top-24 h-[34rem] w-[34rem] rounded-full"
        />
        <div
          aria-hidden
          className="signin-aurora signin-aurora-b pointer-events-none absolute -bottom-32 -right-24 h-[30rem] w-[30rem] rounded-full"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.11),transparent_45%)]"
        />
        <svg
          aria-hidden
          viewBox="0 0 520 320"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="pointer-events-none absolute -bottom-12 end-0 h-72 w-2/3 text-white opacity-[0.10]"
        >
          <path d="M-20 260C80 188 164 300 298 196S470 116 560 172" />
          <path d="M-20 292C88 220 178 332 316 228S486 148 560 200" />
          <path d="M-20 228C72 156 150 268 280 164S452 84 560 144" />
        </svg>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-[#dbeafe] text-[13px] font-black tracking-tight text-[#0b4a8f] shadow-[0_18px_36px_-18px_rgba(0,0,0,0.75)] ring-1 ring-white/60">
              A+
              <span
                aria-hidden
                className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#7dd3fc] shadow-[0_0_14px_rgba(125,211,252,0.9)] ring-2 ring-[#061a38]"
              />
            </div>
            <div className="min-w-0">
              <p dir="ltr" className="text-[17px] font-semibold leading-tight tracking-[-0.02em]">
                AcademiA+
              </p>
              <p className="mt-0.5 truncate text-[11px] text-white/65">
                {t("Smart Campus Student Support System")}
              </p>
            </div>
            <span
              aria-hidden
              className="ms-auto hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/55 backdrop-blur md:inline-flex"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#7dd3fc] shadow-[0_0_10px_rgba(125,211,252,0.8)]" />
              {t("University")}
            </span>
          </div>

          <label className="mt-6 block">
            <span className="sr-only">{t("Search university")}</span>
            <span className="relative block">
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.2 13.2 17 17" strokeLinecap="round" />
              </svg>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("Search university, city or domain")}
                className="w-full rounded-2xl border border-white/20 bg-white/[0.08] py-3 ps-10 pe-10 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] outline-none backdrop-blur-xl transition placeholder:text-white/50 focus:border-[#7dd3fc]/70 focus:bg-white/[0.12] focus:ring-4 focus:ring-[#38bdf8]/15"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t("Clear")}
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  {t("Clear")}
                </button>
              ) : null}
            </span>
          </label>

          <p className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full bg-[#7dd3fc] shadow-[0_0_12px_rgba(125,211,252,0.8)]"
            />
            {t("{n} universities", { n: filtered.length })}
          </p>

          <ul className="nav-scroll -me-2 mt-2.5 min-h-0 max-h-[52vh] flex-1 space-y-2 overflow-y-auto pe-2 pb-1 md:max-h-none">
            {filtered.map((u, index) => {
              const active = u.slug === selected;

              return (
                <li
                  key={u.slug}
                  className="motion-row"
                  style={{ animationDelay: `${Math.min(index, 9) * 28}ms` }}
                >
                  <button
                    type="button"
                    onClick={() => choose(u.slug)}
                    aria-pressed={active}
                    className={[
                      "group relative flex w-full items-center gap-3.5 rounded-2xl border px-3 py-2.5 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7dd3fc]/70",
                      active
                        ? "border-white/80 bg-white text-[#0b4a8f] shadow-[0_20px_40px_-22px_rgba(0,0,0,0.65),0_0_0_1px_rgba(255,255,255,0.35)]"
                        : "border-white/10 bg-white/[0.055] text-white backdrop-blur-md hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.11] hover:shadow-[0_18px_34px_-24px_rgba(0,0,0,0.75)]",
                    ].join(" ")}
                  >
                    {/* The wordmarks are the universities' own white-ink
                        versions, so they sit on the navy chip in their
                        original colours instead of being inverted. */}
                    <span
                      className={[
                        "relative flex h-12 w-[122px] shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 transition",
                        active
                          ? "bg-[#0e3a6d] ring-[#0e3a6d]/40"
                          : "bg-[#0b2548]/80 ring-white/20 group-hover:ring-white/35",
                      ].join(" ")}
                    >
                      <Wordmark
                        src={u.logo}
                        className="h-full w-full object-contain p-1.5"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium tracking-[-0.01em]">
                        {u.name}
                      </span>
                      <span
                        className={[
                          "mt-0.5 block truncate text-[11px]",
                          active ? "text-[#0b4a8f]/70" : "text-white/60",
                        ].join(" ")}
                      >
                        {u.localName} · {u.city} · @{u.domains[0]}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={[
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition",
                        active
                          ? "bg-[#0b4a8f] text-white shadow-[0_8px_16px_-8px_rgba(11,74,143,0.8)]"
                          : "border border-white/15 text-white/45 group-hover:border-white/35 group-hover:text-white",
                      ].join(" ")}
                    >
                      {active ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="h-3.5 w-3.5">
                          <path d="m5 12.5 4.2 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                          <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" className="rtl-flip" />
                        </svg>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}

            {filtered.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-white/25 bg-white/[0.04] px-4 py-8 text-center text-xs leading-relaxed text-white/60 backdrop-blur">
                {t(
                  "No university matches “{q}”. A new one is one entry in lib/universities.ts.",
                  { q: query },
                )}
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      {/* ---------- Layers 2 and 3: role, then credentials ---------- */}
      <section
        id="signin-panel"
        className="auth-panel relative flex items-start justify-center overflow-hidden px-4 pb-9 pt-16 sm:px-6 md:h-screen md:items-center md:py-9 md:overflow-y-auto"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="auth-glow auth-glow-a absolute -right-24 -top-28 h-[26rem] w-[26rem] rounded-full" />
          <div className="auth-glow auth-glow-b absolute -bottom-28 -left-24 h-[24rem] w-[24rem] rounded-full" />
          <div className="auth-dotgrid absolute inset-0 opacity-60" />
        </div>

        {university ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0 flex items-end justify-center overflow-hidden pb-[3%]"
          >
            {university.watermark ? (
              <div className="relative aspect-square w-[58%] max-w-[24rem] shrink-0 opacity-[0.075]">
                <Image
                  src={university.watermark}
                  alt=""
                  fill
                  sizes="70vw"
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="relative h-[72%] w-[92%] shrink-0 opacity-[0.035] invert">
                <Image
                  src={university.logo}
                  alt=""
                  fill
                  sizes="70vw"
                  className="object-contain"
                />
              </div>
            )}
          </div>
        ) : null}

        <div className="absolute end-4 top-4 z-30 sm:end-5 sm:top-5">
          <LanguageSwitcher />
        </div>

        <div
          className={`relative z-10 w-full ${
            !university || (needsSchool && !schoolPicked)
              ? "max-w-3xl"
              : "max-w-md"
          }`}
        >
          {error && !university ? (
            <p
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm leading-relaxed text-red-700 shadow-[0_12px_26px_-20px_rgba(220,38,38,0.6)] backdrop-blur"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="mt-0.5 h-4 w-4 shrink-0"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5v5.5M12 16.2v.2" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
            </p>
          ) : null}
          {!university ? (
            <div className="motion-panel relative overflow-hidden rounded-[30px] border border-white/80 bg-white/85 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_34px_70px_-40px_rgba(15,23,42,0.5)] backdrop-blur-xl sm:p-7">
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0b4a8f] via-[#38bdf8] to-transparent"
              />
              <div className="flex items-center justify-between gap-3">
                <AuthSteps current={1} />
                <span
                  aria-hidden
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] text-[#1d4ed8] ring-1 ring-[#dbeafe]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5">
                    <path d="M3.5 20.5h17M5.5 20.5V9.5L12 4l6.5 5.5v11M9.5 20.5v-5h5v5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
              <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.03em] text-[#0f172a] sm:text-[25px]">
                {t("Choose university")}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {t("Pick one on the left to continue.")}
              </p>

              {/* Soft campus-map illustration: river, park, roads, buildings,
                  pulsing pins and a moving route. Decorative and reduced-motion safe. */}
              <div className="campus-preview relative mt-4 h-44 overflow-hidden rounded-[22px] border border-[#dbe7f6] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:h-56">
                <svg
                  aria-hidden
                  viewBox="0 0 640 240"
                  preserveAspectRatio="xMidYMid slice"
                  fill="none"
                  className="h-full w-full"
                >
                  {/* park areas */}
                  <ellipse cx="104" cy="74" rx="86" ry="46" fill="#bbf7d0" opacity="0.42" />
                  <ellipse cx="524" cy="60" rx="96" ry="50" fill="#bbf7d0" opacity="0.36" />
                  <ellipse cx="318" cy="36" rx="70" ry="30" fill="#bae6fd" opacity="0.32" />

                  {/* river */}
                  <path
                    d="M-20 198C104 160 176 232 296 208S470 158 660 194"
                    stroke="#bae6fd"
                    strokeWidth="24"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <path
                    d="M-20 198C104 160 176 232 296 208S470 158 660 194"
                    stroke="#e0f2fe"
                    strokeWidth="7"
                    strokeLinecap="round"
                    opacity="0.9"
                  />

                  {/* roads */}
                  <path
                    d="M20 152C132 122 196 58 322 72S508 150 632 118"
                    stroke="#dbeafe"
                    strokeWidth="18"
                    strokeLinecap="round"
                  />
                  <path
                    d="M20 152C132 122 196 58 322 72S508 150 632 118"
                    stroke="#ffffff"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M114 242C176 192 258 170 340 118S436 48 530 26"
                    stroke="#dbeafe"
                    strokeWidth="15"
                    strokeLinecap="round"
                  />
                  <path
                    d="M114 242C176 192 258 170 340 118S436 48 530 26"
                    stroke="#ffffff"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />

                  {/* buildings */}
                  <g stroke="#bfdbfe" strokeWidth="1.5">
                    <rect x="196" y="86" width="46" height="34" rx="7" fill="#ffffff" />
                    <rect x="252" y="52" width="62" height="46" rx="8" fill="#f8fbff" />
                    <rect x="358" y="96" width="48" height="36" rx="7" fill="#ffffff" />
                    <rect x="452" y="58" width="58" height="40" rx="8" fill="#f8fbff" />
                    <rect x="302" y="150" width="40" height="28" rx="6" fill="#ffffff" />
                  </g>
                  <g fill="#bfdbfe">
                    <rect x="266" y="64" width="8" height="8" rx="2" />
                    <rect x="282" y="64" width="8" height="8" rx="2" />
                    <rect x="266" y="78" width="8" height="8" rx="2" />
                    <rect x="282" y="78" width="8" height="8" rx="2" />
                    <rect x="466" y="70" width="8" height="8" rx="2" />
                    <rect x="482" y="70" width="8" height="8" rx="2" />
                    <rect x="466" y="84" width="8" height="8" rx="2" />
                    <rect x="482" y="84" width="8" height="8" rx="2" />
                  </g>

                  {/* trees */}
                  <g fill="#86efac" opacity="0.72">
                    <circle cx="96" cy="62" r="10" />
                    <circle cx="118" cy="78" r="7" />
                    <circle cx="76" cy="86" r="6" />
                    <circle cx="562" cy="52" r="9" />
                    <circle cx="584" cy="70" r="7" />
                    <circle cx="538" cy="76" r="6" />
                    <circle cx="164" cy="176" r="7" />
                    <circle cx="420" cy="196" r="8" />
                    <circle cx="452" cy="184" r="5" />
                    <circle cx="406" cy="40" r="6" />
                  </g>

                  {/* animated route */}
                  <path
                    d="M62 134C142 112 186 82 254 77S396 128 456 106S548 54 604 64"
                    stroke="#2563eb"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    className="campus-route"
                  />

                  {/* pins */}
                  <g transform="translate(254, 78)">
                    <circle cx="0" cy="-19" r="12" fill="none" stroke="#38bdf8" strokeWidth="2" className="campus-pin-ring" />
                    <g className="campus-pin">
                      <path d="M0 0C-7-9-9-15-9-19a9 9 0 1 1 18 0C9-15 7-9 0 0Z" fill="#0b4a8f" />
                      <circle cx="0" cy="-19" r="3.4" fill="#ffffff" />
                    </g>
                  </g>
                  <g transform="translate(456, 106)">
                    <circle cx="0" cy="-19" r="12" fill="none" stroke="#34d399" strokeWidth="2" className="campus-pin-ring campus-pin-ring-b" />
                    <g className="campus-pin campus-pin-b">
                      <path d="M0 0C-7-9-9-15-9-19a9 9 0 1 1 18 0C9-15 7-9 0 0Z" fill="#059669" />
                      <circle cx="0" cy="-19" r="3.4" fill="#ffffff" />
                    </g>
                  </g>
                  <g transform="translate(604, 64)">
                    <circle cx="0" cy="-19" r="12" fill="none" stroke="#f59e0b" strokeWidth="2" className="campus-pin-ring campus-pin-ring-c" />
                    <g className="campus-pin campus-pin-c">
                      <path d="M0 0C-7-9-9-15-9-19a9 9 0 1 1 18 0C9-15 7-9 0 0Z" fill="#d97706" />
                      <circle cx="0" cy="-19" r="3.4" fill="#ffffff" />
                    </g>
                  </g>
                </svg>

                <div className="absolute start-3 top-3 flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-[#0b4a8f] shadow-[0_10px_24px_-16px_rgba(11,74,143,0.7)] backdrop-blur">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#e0f2fe] text-[#0284c7]">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3" aria-hidden>
                      <path d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21Z" strokeLinejoin="round" />
                      <circle cx="12" cy="10.8" r="2.2" />
                    </svg>
                  </span>
                  {t("Student campus map")}
                </div>

                <div className="campus-float absolute bottom-3 end-3 hidden items-center gap-1.5 rounded-xl border border-white/80 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-[#065f46] shadow-[0_12px_26px_-16px_rgba(5,150,105,0.7)] backdrop-blur sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
                  {t("Attendance")}
                </div>
                <div className="campus-float campus-float-b absolute bottom-3 start-3 hidden items-center gap-1.5 rounded-xl border border-white/80 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-[#5b21b6] shadow-[0_12px_26px_-16px_rgba(124,58,237,0.65)] backdrop-blur sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#a78bfa]" />
                  {t("EMA support")}
                </div>
              </div>

              {/* Four quiet feature notes that explain the product before sign-in. */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-3">
                {WELCOME_FEATURES.map((feature) => (
                  <div
                    key={feature.label}
                    className="flex items-center gap-3 rounded-2xl border border-[#e3e8f1] bg-white/90 px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-[#bfdbfe] hover:shadow-[0_14px_30px_-22px_rgba(11,74,143,0.55)] sm:px-3.5 sm:py-3"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${feature.accent}`}>
                      {feature.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-bold leading-[1.25] tracking-[-0.01em] text-[#0f172a] sm:text-[13px]">
                        {t(feature.label)}
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-[1.35] text-slate-500 sm:text-[11.5px]">
                        {t(feature.line)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div
              key={`${university.slug}-${role ?? "role"}-${stepNumber}`}
              className="motion-panel"
            >
              {/* The university takes over the top of the panel: its own logo,
                  its own name, so the person can see which door this is before
                  reading a single label. */}
              <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#08254f] via-[#0b4a8f] to-[#1367c7] px-5 py-4 text-white shadow-[0_24px_44px_-28px_rgba(8,37,79,0.85)] ring-1 ring-white/10">
                <div aria-hidden className="signin-band-grid pointer-events-none absolute inset-0 opacity-35" />
                <div
                  aria-hidden
                  className="pointer-events-none absolute -end-10 -top-16 h-40 w-40 rounded-full bg-[#38bdf8]/25 blur-3xl"
                />
                <span
                  aria-hidden
                  className="hero-sheen pointer-events-none absolute inset-y-0 start-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                />
                <div className="relative flex items-start gap-3.5">
                  <span className="relative flex h-12 w-[112px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0e3a6d] shadow-inner ring-1 ring-white/30 sm:h-16 sm:w-[150px]">
                    <Wordmark
                      src={university.logo}
                      className="h-full w-full object-contain p-1.5"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60 sm:flex">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#7dd3fc] shadow-[0_0_10px_rgba(125,211,252,0.8)]" />
                      {t("Welcome to")}
                    </span>
                    <span className="block text-[13.5px] font-semibold leading-snug tracking-[-0.01em] sm:mt-0.5 sm:text-[15px]">
                      {university.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-white/70">
                      {university.localName} · @{university.domains[0]}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      setRole(null);
                      setSchool(null);
                      setError(null);
                    }}
                    className="shrink-0 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur transition hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    {t("Change")}
                  </button>
                </div>
              </div>

              <div className="relative mt-4 overflow-hidden rounded-[26px] border border-white/80 bg-white/95 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_30px_60px_-36px_rgba(15,23,42,0.45)] backdrop-blur-xl">
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0b4a8f] via-[#38bdf8] to-transparent"
                />
                <AuthSteps current={stepNumber} labels={stepLabels} />

                {university.status !== "live" ? (
                  <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                    {t(
                      "Sign-in is not open for {name} on this deployment yet — its accounts do not exist in the database.",
                      { name: university.name },
                    )}
                  </p>
                ) : null}

                {error ? (
                  <p
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm leading-relaxed text-red-700"
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="mt-0.5 h-4 w-4 shrink-0"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7.5v5.5M12 16.2v.2" strokeLinecap="round" />
                    </svg>
                    <span>{error}</span>
                  </p>
                ) : null}

                {!role ? (
                  <RoleStep
                    onChoose={(chosen) => {
                      setRole(chosen);
                      setSchool(null);
                      setError(null);
                    }}
                  />
                ) : needsSchool && !schoolPicked ? (
                  <SchoolStep
                    selected={school}
                    onChoose={(slug) => {
                      setSchool(slug);
                      setError(null);
                    }}
                    onBack={() => {
                      setRole(null);
                      setSchool(null);
                      setError(null);
                    }}
                  />
                ) : (
                  <CredentialStep
                    university={university}
                    role={role}
                    roleLabel={
                      roleChoices.find((choice) => choice.role === role)
                        ?.label ?? role
                    }
                    school={needsSchool ? schoolPicked : null}
                    next={next}
                    onBack={() => {
                      if (needsSchool) {
                        setSchool(null);
                      } else {
                        setRole(null);
                      }
                      setError(null);
                    }}
                    onChangeRole={() => {
                      setRole(null);
                      setSchool(null);
                      setError(null);
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function RoleStep({ onChoose }: { onChoose: (role: Role) => void }) {
  const t = useT();
  const accents: Record<Role, string> = {
    student: "from-[#0ea5e9]/15 to-[#38bdf8]/10 text-[#0369a1] ring-[#7dd3fc]/60",
    faculty: "from-[#6366f1]/15 to-[#818cf8]/10 text-[#4338ca] ring-[#a5b4fc]/60",
    admin: "from-[#f59e0b]/15 to-[#fbbf24]/10 text-[#b45309] ring-[#fcd34d]/60",
  };
  return (
    <ul className="mt-5 space-y-3">
      {roleChoices.map((choice, index) => (
        <li
          key={choice.role}
          className="motion-row"
          style={{ animationDelay: `${index * 70}ms` }}
        >
          <button
            type="button"
            onClick={() => onChoose(choice.role)}
            className="group relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] outline-none transition duration-200 hover:-translate-y-0.5 hover:border-[#0b4a8f]/35 hover:bg-[#f8fbff] hover:shadow-[0_18px_36px_-24px_rgba(11,74,143,0.55)] focus-visible:border-[#1d4ed8] focus-visible:ring-4 focus-visible:ring-[#1d4ed8]/15 active:translate-y-0"
          >
            <span
              aria-hidden
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 transition duration-200 group-hover:scale-[1.04] ${accents[choice.role]}`}
            >
              <RoleIcon role={choice.role} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold tracking-[-0.015em] text-[#0f172a]">
                {t(choice.label)}
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                {t(choice.line)}
              </span>
            </span>
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] text-slate-400 transition duration-200 group-hover:border-[#0b4a8f]/30 group-hover:bg-[#0b4a8f] group-hover:text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4 rtl-flip">
                <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * Layer 3 for ZZU faculty: which school do you teach in.
 *
 * Thirty-eight tiles would be a wall of text as a list, so they are laid out
 * four to a row (five on a wide screen) with the same staggered entrance the
 * university list uses, plus a search box for the long names.
 */
function SchoolStep({
  selected,
  onChoose,
  onBack,
}: {
  selected: string | null;
  onChoose: (slug: string) => void;
  onBack: () => void;
}) {
  const t = useT();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ZZU_SCHOOLS;
    return ZZU_SCHOOLS.filter((s) => s.name.toLowerCase().includes(needle));
  }, [query]);

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-medium">{t("Choose your school")}</h2>
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-slate-500 underline hover:text-slate-900"
        >
          {t("Change role")}
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {t("Faculty sign in through the school they belong to.")}
      </p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("Search school")}
        aria-label={t("Search school")}
        className="mt-4 w-full rounded-xl border border-[#d8e0ec] px-3.5 py-2.5 text-sm outline-none transition placeholder:text-[#94a3b8] hover:border-[#bcc9db] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
      />

      <p className="mt-3 text-[11px] uppercase tracking-wider text-slate-400">
        {t("{n} schools", { n: filtered.length })}
      </p>

      <ul className="mt-2 grid max-h-[46vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {filtered.map((s, index) => {
          const active = s.slug === selected;
          return (
            <li
              key={s.slug}
              className="motion-row"
              style={{ animationDelay: `${Math.min(index, 19) * 22}ms` }}
            >
              <button
                type="button"
                onClick={() => onChoose(s.slug)}
                aria-pressed={active}
                className={[
                  "flex h-full w-full items-start rounded-xl border px-2.5 py-2.5 text-left text-[11.5px] font-medium leading-snug transition duration-200",
                  active
                    ? "border-[#1d4ed8] bg-gradient-to-br from-[#1d4ed8] to-[#0b4a8f] text-white shadow-[0_10px_22px_-16px_rgba(29,78,216,0.9)]"
                    : "border-[#e3e8f1] bg-white text-[#475569] hover:-translate-y-0.5 hover:border-[#1d4ed8]/50 hover:bg-[#f8fbff] hover:text-[#1d4ed8]",
                ].join(" ")}
              >
                {s.name}
              </button>
            </li>
          );
        })}
      </ul>

      {filtered.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-5 text-center text-xs text-slate-500">
          {t("No school matches “{q}”.", { q: query })}
        </p>
      ) : null}
    </>
  );
}

function CredentialStep({
  university,
  role,
  roleLabel,
  school,
  next,
  onBack,
  onChangeRole,
}: {
  university: University;
  role: Role;
  roleLabel: string;
  school: { slug: string; name: string } | null;
  next: string | null;
  onBack: () => void;
  onChangeRole: () => void;
}) {
  // The password can be looked at, but only for three seconds: long enough to
  // check a typed character, short enough that it is not left on screen in a
  // lecture hall or a shared lab machine. A second press restarts the clock.
  const t = useT();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [rememberEmail, setRememberEmail] = useState(true);
  const hideTimer = useRef<number | null>(null);

  // Only the email is remembered. The password is never stored on this device.
  useEffect(() => {
    const saved = window.localStorage.getItem("academia_login_email");
    // A remembered address from another university's sign-in would only bounce
    // off the domain check, so it is not filled in here.
    const belongs = university.domains.some((domain) =>
      saved?.toLowerCase().endsWith(`@${domain}`),
    );
    if (saved && belongs) setEmail(saved);
  }, [university.domains]);

  useEffect(
    () => () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    },
    [],
  );

  function revealPassword() {
    setShowPassword(true);
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShowPassword(false), 3000);
  }

  return (
    <>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] text-[#1d4ed8] ring-1 ring-[#dbeafe]"
          >
            <RoleIcon role={role} />
          </span>
          <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.02em] text-[#0f172a]">
            {t("Sign in / Log in as {role}", {
              role: t(roleLabel).toLowerCase(),
            })}
          </h2>
        </div>
        <button
          type="button"
          onClick={onChangeRole}
          className="mt-1 shrink-0 rounded-full border border-[#e2e8f0] px-2.5 py-1 text-[11px] font-medium text-slate-500 transition hover:border-[#0b4a8f]/30 hover:bg-[#f8fbff] hover:text-[#0b4a8f]"
        >
          {t("Change role")}
        </button>
      </div>

      {school ? (
        <div className="motion-panel mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#0b4a8f]/15 bg-[#0b4a8f]/5 px-3 py-2">
          <span className="text-[12px] font-medium leading-snug text-[#0b4a8f]">
            {school.name}
          </span>
          <button
            type="button"
            onClick={onBack}
            className="shrink-0 text-[11px] text-slate-500 underline hover:text-slate-900"
          >
            {t("Change school")}
          </button>
        </div>
      ) : null}

      <p className="mt-1 text-sm text-slate-600">
        {t("Use the {name} account your administrator registered for you.", {
          name: university.name,
        })}
      </p>

      <form
        action={signIn}
        onSubmit={() => {
          if (rememberEmail) {
            window.localStorage.setItem("academia_login_email", email);
          } else {
            window.localStorage.removeItem("academia_login_email");
          }
        }}
      >
        <input type="hidden" name="university" value={university.slug} />
        <input type="hidden" name="role" value={role} />
        {school ? (
          <input type="hidden" name="school" value={school.slug} />
        ) : null}
        {next ? <input type="hidden" name="next" value={next} /> : null}

        <label className="mt-4 block text-sm font-medium" htmlFor="email">
          {t("Email or student / staff ID")}
        </label>
        <input
          id="email"
          name="email"
          type="text"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={`yourname@${university.domains[0]} or your roll number`}
          className="mt-1.5 w-full rounded-xl border border-[#d8e0ec] bg-white px-3.5 py-2.5 text-sm shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] outline-none transition placeholder:text-[#94a3b8] hover:border-[#bcc9db] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
        />
        <p className="mt-1 text-xs text-slate-500">
          {t(
            "Your account is created by the administrator. Sign in with your university email or the roll number they gave you.",
          )}
        </p>
        <label className="mt-2 flex items-center gap-2 text-[12px] text-slate-600">
          <input
            type="checkbox"
            checked={rememberEmail}
            onChange={(event) => setRememberEmail(event.target.checked)}
          />
          {t("Remember my email on this device (never my password)")}
        </label>

        <label className="mt-4 block text-sm font-medium" htmlFor="password">
          {t("Password")}
        </label>
        <div className="relative mt-1">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-[#d8e0ec] bg-white py-2.5 ps-3.5 pe-16 text-sm shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] outline-none transition hover:border-[#bcc9db] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
          />
          <button
            type="button"
            onClick={revealPassword}
            aria-pressed={showPassword}
            aria-label={
              showPassword
                ? t("Hide password — visible for 3 seconds")
                : t("Show password for 3 seconds")
            }
            className="absolute inset-y-0 end-1 my-auto h-7 rounded-md px-2 text-xs font-medium text-[#0b4a8f] transition hover:bg-[#0b4a8f]/10"
          >
            {showPassword ? t("Hide") : t("Show")}
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {showPassword
            ? t("Visible for 3 seconds, then hidden again.")
            : t("Press Show to check what you typed.")}
        </p>

        <button
          type="submit"
          className="group relative mt-5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#0b4a8f] via-[#1554b4] to-[#1d4ed8] px-4 py-3 text-sm font-semibold text-white shadow-[0_16px_32px_-16px_rgba(29,78,216,0.8)] ring-1 ring-white/10 transition duration-150 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_20px_38px_-16px_rgba(29,78,216,0.85)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7dd3fc] focus-visible:ring-offset-2 active:translate-y-0"
        >
          <span
            aria-hidden
            className="hero-sheen pointer-events-none absolute inset-y-0 start-0 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
          <span className="relative">{t("Sign in / Log in")}</span>
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="relative h-4 w-4 rtl-flip transition group-hover:translate-x-0.5">
            <path d="M4 12h15M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="mt-3 flex items-center justify-between gap-3 text-xs">
          <Link
            href="/forgot-password"
            className="text-slate-600 underline hover:text-slate-900"
          >
            {t("Forgot password? Reset by email")}
          </Link>
          <Link
            href={`/login/phone?u=${university.slug}`}
            className="text-right text-slate-600 underline hover:text-slate-900"
          >
            {t("Use a phone instead")}
          </Link>
        </div>

        <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
          {t(
            "First time here? Sign in with the password your administrator gave you, then change it from Change password in the header. There is no public sign-up — accounts are created by the university.",
          )}
        </p>
        <p className="mt-2 text-center text-xs text-slate-500">
          {t("Setting up a university for the first time?")}{" "}
          <Link href="/setup" className="font-medium text-[#0b4a8f] underline">
            {t("Create the first administrator")}
          </Link>
        </p>
      </form>
    </>
  );
}
