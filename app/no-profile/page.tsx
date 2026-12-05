import Link from "next/link";
import { signOut } from "@/app/login/actions";

export default function NoProfilePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h1 className="text-lg font-semibold text-amber-900">
          Signed in, but no profile found
        </h1>
        <p className="mt-2 text-sm text-amber-800">
          Your account exists but has no row in <code>public.profiles</code>.
          This usually means the seed has not been run, or the trigger that
          creates a profile on sign-up failed.
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-amber-800">
          <li>Open Supabase → SQL Editor</li>
          <li>
            Run <code>db/seed.sql</code>
          </li>
          <li>Sign out and sign in again</li>
        </ol>
        <div className="mt-5 flex items-center gap-3">
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white"
            >
              Sign out
            </button>
          </form>
          <Link href="/login" className="text-xs underline text-amber-900">
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
