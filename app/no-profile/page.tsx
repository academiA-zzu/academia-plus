import Link from "next/link";
import { signOut } from "@/app/login/actions";

export default function NoProfilePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h1 className="text-lg font-semibold text-amber-900">
          Signed in, but no student or staff record found
        </h1>
        <p className="mt-2 text-sm text-amber-800">
          Your account exists, but the university has not attached a student or
          staff record to it yet. Teaching, attendance and your own pages open
          once that record is added.
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-amber-800">
          <li>Send your student ID and university email to the administrator.</li>
          <li>Sign out and sign in again once they confirm it is added.</li>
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
