export default function Loading() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200" />
          <div className="space-y-1.5">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-2.5 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-2 h-3 w-72 animate-pulse rounded bg-slate-100" />

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="h-36 animate-pulse rounded-xl bg-slate-100 sm:col-span-1" />
          <div className="h-36 animate-pulse rounded-xl bg-slate-100 sm:col-span-2" />
        </div>
      </main>
    </div>
  );
}
