import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthBrandPanel } from "@/components/AuthBrandPanel";
import { AuthSteps } from "@/components/AuthSteps";
import { domainList, findUniversity } from "@/lib/universities";
import { signIn } from "./actions";

/**
 * Layers two and three of the sign-in: role, then credentials.
 *
 * Both live on one route because they are the same page with one more answer
 * known — /login?u=zzu asks the role, /login?u=zzu&role=student asks the
 * password. Keeping the answer in the address means a reload, a back button or
 * a pasted link all land on the same step.
 *
 * The chosen role is a courtesy, not a permission: after sign-in the dashboard
 * is decided by the role stored in the database, so picking "Administrator"
 * without an administrator account still lands a student on /student.
 */

const roleChoices = [
  {
    role: "student",
    label: "Student",
    line: "Attendance, notices, leave requests, EMA answers",
    hint: "Signs in with a student email",
  },
  {
    role: "faculty",
    label: "Faculty",
    line: "Sessions, rotating attendance codes, approvals",
    hint: "Signs in with a staff email",
  },
  {
    role: "admin",
    label: "Administrator",
    line: "People, classes, documents and the audit trail",
    hint: "Signs in with a university staff email",
  },
] as const;

type Search = {
  u?: string;
  role?: string;
  error?: string;
  next?: string;
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { u, role, error, next } = await searchParams;

  // No university yet: layer one has not happened.
  if (!u) redirect("/");

  const university = findUniversity(u);
  if (!university) redirect("/");

  const chosenRole = roleChoices.find((choice) => choice.role === role);

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      <AuthBrandPanel />

      <section className="flex min-h-screen items-center justify-center px-4 py-10 lg:min-h-0">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0b4a8f] text-xl font-bold text-white">
              A+
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">AcademiA+</h1>
            <p className="mt-1 text-sm text-slate-600">
              Smart Campus Student Support System
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <AuthSteps current={chosenRole ? 3 : 2} />

            {/* Which university is in play, and a way out of a wrong pick. */}
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b4a8f]/10 text-[10px] font-bold text-[#0b4a8f]">
                {university.shortName}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-900">
                  {university.name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {domainList(university)}
                </span>
              </span>
              <Link
                href="/"
                className="shrink-0 text-xs text-slate-500 underline hover:text-slate-900"
              >
                Change
              </Link>
            </div>

            {chosenRole ? (
              <CredentialStep
                universitySlug={university.slug}
                universityName={university.name}
                emailPlaceholder={`yourname@${university.domains[0]}`}
                emailHint={`Only ${domainList(university)} addresses belong to this university.`}
                role={chosenRole.role}
                roleLabel={chosenRole.label}
                error={error}
                next={next}
              />
            ) : (
              <RoleStep universitySlug={university.slug} />
            )}
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            <Link href="/" className="underline hover:text-slate-700">
              Back to university choice
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}

function RoleStep({ universitySlug }: { universitySlug: string }) {
  return (
    <>
      <h2 className="mt-4 text-lg font-medium">How do you sign in?</h2>
      <p className="mt-1 text-sm text-slate-600">
        The three roles see different screens. Your account decides which one
        you actually get.
      </p>

      <ul className="mt-5 space-y-3">
        {roleChoices.map((choice) => (
          <li key={choice.role}>
            <Link
              href={`/login?u=${universitySlug}&role=${choice.role}`}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition hover:border-[#0b4a8f] hover:bg-[#0b4a8f]/5"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900">
                  {choice.label}
                </span>
                <span className="block text-xs text-slate-500">
                  {choice.line}
                </span>
              </span>
              <span
                aria-hidden
                className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0b4a8f]"
              >
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function CredentialStep({
  universitySlug,
  universityName,
  emailPlaceholder,
  emailHint,
  role,
  roleLabel,
  error,
  next,
}: {
  universitySlug: string;
  universityName: string;
  emailPlaceholder: string;
  emailHint: string;
  role: string;
  roleLabel: string;
  error?: string;
  next?: string;
}) {
  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-medium">Sign in as {roleLabel.toLowerCase()}</h2>
        <Link
          href={`/login?u=${universitySlug}`}
          className="text-xs text-slate-500 underline hover:text-slate-900"
        >
          Change role
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Use the {universityName} email address that was registered for you.
      </p>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <form action={signIn}>
        <input type="hidden" name="university" value={universitySlug} />
        <input type="hidden" name="role" value={role} />
        {next ? <input type="hidden" name="next" value={next} /> : null}

        <label className="mt-5 block text-sm font-medium" htmlFor="email">
          Email Address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder={emailPlaceholder}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
        />
        <p className="mt-1 text-xs text-slate-500">{emailHint}</p>

        <label className="mt-4 block text-sm font-medium" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
        />

        <button
          type="submit"
          className="mt-6 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72]"
        >
          Sign in
        </button>

        <div className="mt-3 text-left">
          <Link
            href={`/login/phone?u=${universitySlug}`}
            className="text-xs text-slate-600 underline hover:text-slate-900"
          >
            Sign in with a phone number (SMS code)
          </Link>
        </div>

        <p className="mt-3 text-center text-xs text-slate-500">
          Accounts are created by the administrator. There is no public sign-up.
        </p>
      </form>
    </>
  );
}
