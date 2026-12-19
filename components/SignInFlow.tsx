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
    <main className="min-h-screen md:grid md:grid-cols-[1.05fr_1fr]">
      {/* ---------- Layer 1: which university ---------- */}
      <section className="relative flex flex-col overflow-hidden bg-[#0b4a8f] px-5 py-7 text-white sm:px-7 md:h-screen md:px-9 md:py-9">
        <CampusSlideshow images={images} />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-[#0b4a8f]">
              A+
            </div>
            <div>
              <p dir="ltr" className="text-base font-semibold leading-tight">
                AcademiA+
              </p>
              <p className="text-[11px] text-white/70">
                {t("Smart Campus Student Support System")}
              </p>
            </div>
          </div>

          <label className="mt-6 block">
            <span className="sr-only">{t("Search university")}</span>
            <span className="relative block">
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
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
                className="w-full rounded-xl border border-white/25 bg-white/10 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-white/55 outline-none backdrop-blur transition focus:border-white/60 focus:bg-white/15 focus:ring-2 focus:ring-white/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t("Clear")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs text-white/70 hover:bg-white/10 hover:text-white"
                >
                  {t("Clear")}
                </button>
              ) : null}
            </span>
          </label>

          <p className="mt-4 text-[11px] uppercase tracking-wider text-white/55">
            {t("{n} universities", { n: filtered.length })}
          </p>

          <ul className="-mr-2 mt-2 min-h-0 max-h-[52vh] flex-1 space-y-2 overflow-y-auto pr-2 md:max-h-none">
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
                      "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition duration-200",
                      active
                        ? "border-white/80 bg-white text-[#0b4a8f] shadow-lg"
                        : "border-white/15 bg-white/5 text-white hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10",
                    ].join(" ")}
                  >
                    {/* The wordmarks are the universities' own white-ink
                        versions, so they sit on the navy chip in their
                        original colours instead of being inverted. */}
                    <span
                      className={[
                        "relative flex h-11 w-[116px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#0e3a6d] ring-1",
                        active ? "ring-[#0e3a6d]/40" : "ring-white/25",
                      ].join(" ")}
                    >
                      <Wordmark
                        src={u.logo}
                        className="h-full w-full object-contain p-1.5"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {u.name}
                      </span>
                      <span
                        className={[
                          "block truncate text-[11px]",
                          active ? "text-[#0b4a8f]/70" : "text-white/60",
                        ].join(" ")}
                      >
                        {u.localName} · {u.city} · @{u.domains[0]}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}

            {filtered.length === 0 ? (
              <li className="rounded-xl border border-dashed border-white/25 px-3 py-6 text-center text-xs text-white/60">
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
        className="auth-panel relative flex items-start justify-center overflow-hidden px-4 py-9 sm:px-6 md:h-screen md:items-center md:overflow-y-auto"
      >
        <div className="absolute right-4 top-4 z-20">
          <LanguageSwitcher />
        </div>
        <div
          className={`relative w-full ${
            needsSchool && !schoolPicked ? "max-w-3xl" : "max-w-md"
          }`}
        >
          {error && !university ? (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700 shadow-sm"
            >
              {error}
            </p>
          ) : null}
          {!university ? (
            <div className="motion-panel rounded-2xl border border-[#e3e8f1] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_48px_-32px_rgba(15,23,42,0.35)]">
              <AuthSteps current={1} />
              <h1 className="mt-4 text-lg font-medium">
                {t("Choose university")}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {t("Pick one on the left to continue.")}
              </p>
            </div>
          ) : (
            <div
              key={`${university.slug}-${role ?? "role"}-${stepNumber}`}
              className="motion-panel"
            >
              {/* The university takes over the top of the panel: its own logo,
                  its own name, so the person can see which door this is before
                  reading a single label. The oversized copy behind the text is
                  the same file, not a second asset. */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b4a8f] to-[#0d5db5] px-5 py-4 text-white shadow-[0_16px_34px_-24px_rgba(11,74,143,0.8)]">
                <div className="relative flex items-start gap-3">
                  <span className="relative flex h-14 w-[142px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0e3a6d] ring-1 ring-white/25">
                    <Wordmark
                      src={university.logo}
                      className="h-full w-full object-contain p-1.5"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] uppercase tracking-wider text-white/60">
                      {t("Welcome to")}
                    </span>
                    <span className="block text-base font-semibold leading-snug">
                      {university.name}
                    </span>
                    <span className="block truncate text-[11px] text-white/70">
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
                    className="shrink-0 text-xs text-white/80 underline hover:text-white"
                  >
                    {t("Change")}
                  </button>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-[#e3e8f1] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_48px_-32px_rgba(15,23,42,0.35)]">
                <AuthSteps current={stepNumber} labels={stepLabels} />

                {university.status !== "live" ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                    {t(
                      "Sign-in is not open for {name} on this deployment yet — its accounts do not exist in the database.",
                      { name: university.name },
                    )}
                  </p>
                ) : null}

                {error ? (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {error}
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

          {/* The chosen university's own colour crest fills the lower part of the
            white panel at 12 %. It is anchored to the bottom and sized from the
            panel's WIDTH, not its height: a height-based size grew upward on a
            short window and slid under the blue welcome band. Every crest is the
            university's published artwork; nothing is recoloured. A university
            without a crest falls back to a grey silhouette of its wordmark,
            because white ink on white paper would be invisible. */}
          {university ? (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center pb-[3%]"
            >
              {university.watermark ? (
                /* shrink-0 matters: as a flex child this box was being squeezed
                 back to the panel width, so every percentage above ~100 % was
                 silently ignored and the crest stopped growing. */
                <div className="relative aspect-square w-[62%] max-w-[20rem] shrink-0 opacity-[0.12]">
                  <Image
                    src={university.watermark}
                    alt=""
                    fill
                    sizes="70vw"
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="relative h-[74%] w-[94%] shrink-0 opacity-[0.04] invert">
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
        </div>
      </section>
    </main>
  );
}

function RoleStep({ onChoose }: { onChoose: (role: Role) => void }) {
  const t = useT();
  return (
    <>
      <ul className="mt-5 space-y-2.5">
        {roleChoices.map((choice) => (
          <li key={choice.role}>
            <button
              type="button"
              onClick={() => onChoose(choice.role)}
              className="group flex w-full items-center gap-3 rounded-xl border border-[#e3e8f1] bg-white px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-150 hover:-translate-y-px hover:border-[#0b4a8f]/50 hover:bg-[#f8fbff] hover:shadow-[0_12px_26px_-20px_rgba(11,74,143,0.5)]"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900">
                  {t(choice.label)}
                </span>
                <span className="block text-xs text-slate-500">
                  {t(choice.line)}
                </span>
              </span>
              <span
                aria-hidden
                className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0b4a8f]"
              >
                →
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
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
      <div className="mt-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-medium">
          {t("Sign in / Log in as {role}", {
            role: t(roleLabel).toLowerCase(),
          })}
        </h2>
        <button
          type="button"
          onClick={onChangeRole}
          className="text-xs text-slate-500 underline hover:text-slate-900"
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
          className="mt-1 w-full rounded-xl border border-[#d8e0ec] px-3.5 py-2.5 text-sm outline-none transition placeholder:text-[#94a3b8] hover:border-[#bcc9db] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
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
            className="w-full rounded-xl border border-[#d8e0ec] py-2.5 pl-3.5 pr-16 text-sm outline-none transition hover:border-[#bcc9db] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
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
            className="absolute inset-y-0 right-1 my-auto h-7 rounded-md px-2 text-xs font-medium text-[#0b4a8f] transition hover:bg-[#0b4a8f]/10"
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
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#0b4a8f] to-[#1d4ed8] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-14px_rgba(29,78,216,0.75)] transition duration-150 hover:-translate-y-px hover:brightness-105 active:translate-y-0"
        >
          {t("Sign in / Log in")}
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
