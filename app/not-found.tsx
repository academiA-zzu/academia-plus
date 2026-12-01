import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <p className="text-5xl font-semibold text-slate-300">404</p>
        <h1 className="mt-3 text-lg font-semibold">This page does not exist</h1>
        <p className="mt-2 text-sm text-slate-600">
          The address may be mistyped, or the page may have moved. Your account
          and your data are unaffected.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-[#0b4a8f] px-3 py-1.5 text-xs font-medium text-white"
        >
          Back to my dashboard
        </Link>
      </div>
    </main>
  );
}
