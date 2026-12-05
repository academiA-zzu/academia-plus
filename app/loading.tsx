export default function Loading() {
  return (
    <div className="min-h-screen bg-[#f5f7fa] lg:grid lg:grid-cols-[264px_1fr]">
      <div className="hidden bg-[#0b1526] lg:block" />
      <div>
        <header className="bg-[#0b1526] px-4 py-4 lg:hidden">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 animate-pulse rounded-xl bg-white/10" />
            <div className="space-y-1.5">
              <div className="h-3 w-24 animate-pulse rounded bg-white/15" />
              <div className="h-2.5 w-32 animate-pulse rounded bg-white/10" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-7 lg:px-10 lg:py-9">
          <div className="h-2.5 w-28 animate-pulse rounded bg-[#e2d9c6]" />
          <div className="mt-3 h-8 w-56 animate-pulse rounded bg-[#e5e7eb]" />
          <div className="mt-2 h-3 w-72 animate-pulse rounded bg-[#e9edf1]" />

          <div className="mt-8 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="h-52 animate-pulse rounded-[18px] bg-[#e9e4d9]" />
            <div className="h-52 animate-pulse rounded-[18px] bg-[#e9edf1]" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-[14px] bg-[#e9edf1]"
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
