import type { ReactNode } from "react";

function Bar({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

function CardBlock({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-[#e3e8f1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Shared loading shell for the three signed-in workspaces.
 *
 * It mirrors the real rail and content width so a slow database read shows a
 * calm skeleton in the right place instead of flashing a different layout.
 */
export function ShellSkeleton({
  variant = "student",
}: {
  variant?: "student" | "faculty" | "admin";
}) {
  const groupSizes =
    variant === "admin"
      ? [7, 4, 7]
      : variant === "faculty"
        ? [5, 5]
        : [6, 5, 3];

  return (
    <div
      aria-busy="true"
      className="app-canvas min-h-screen text-[#0f172a] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]"
    >
      <span role="status" className="sr-only">
        Loading
      </span>

      <aside className="hidden flex-col border-e border-[#e4e9f2] bg-white/95 px-3.5 pb-4 pt-5 lg:sticky lg:top-0 lg:h-screen lg:flex">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Bar className="h-10 w-10 rounded-xl" />
          <div className="space-y-1.5">
            <Bar className="h-3.5 w-24" />
            <Bar className="h-2.5 w-20" />
          </div>
        </div>
        <Bar className="mt-4 h-[52px] w-full rounded-xl" />
        <div className="mt-5 flex-1 space-y-5">
          {groupSizes.map((count, group) => (
            <div key={group}>
              <Bar className="h-2.5 w-16" />
              <div className="mt-2 space-y-1.5">
                {Array.from({ length: count }).map((_, index) => (
                  <Bar key={index} className="h-8 w-full rounded-xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <Bar className="mt-3 h-[92px] w-full rounded-2xl" />
      </aside>

      <div className="min-w-0">
        {/* Mobile skeleton masthead */}
        <div className="lg:hidden">
          <div className="border-b border-[#e4e9f2] bg-white/90 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bar className="h-9 w-9 rounded-xl" />
                <div className="space-y-1.5">
                  <Bar className="h-3.5 w-24" />
                  <Bar className="h-2.5 w-28" />
                </div>
              </div>
              <div className="flex gap-2">
                <Bar className="h-9 w-16 rounded-lg" />
                <Bar className="h-10 w-10 rounded-xl" />
              </div>
            </div>
            <Bar className="mt-2.5 h-2.5 w-32" />
          </div>
          <div className="flex gap-2 border-b border-[#e4e9f2] bg-white/85 px-3 py-2.5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Bar key={index} className="h-7 w-16 shrink-0 rounded-full" />
            ))}
          </div>
        </div>

        {/* Desktop utility bar */}
        <div className="hidden items-center justify-between border-b border-[#e4e9f2] bg-[#f5f8fc]/85 px-6 py-3.5 lg:flex lg:px-9">
          <div className="flex items-center gap-2.5">
            <Bar className="h-6 w-28 rounded-full" />
            <Bar className="h-3 w-32" />
          </div>
          <div className="flex items-center gap-2.5">
            <Bar className="h-8 w-16 rounded-lg" />
            <Bar className="h-8 w-16 rounded-lg" />
            <Bar className="h-3 w-32" />
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-7 lg:px-9 lg:py-8">
          <Bar className="h-8 w-56 max-w-[70%]" />
          <Bar className="mt-3 h-3.5 w-80 max-w-[90%]" />

          <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Bar key={index} className="h-[96px] rounded-2xl" />
            ))}
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <CardBlock>
              <Bar className="h-4 w-32" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Bar className="h-9 w-9 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Bar className="h-3 w-2/3" />
                      <Bar className="h-2.5 w-1/3" />
                    </div>
                    <Bar className="h-5 w-14 rounded-full" />
                  </div>
                ))}
              </div>
            </CardBlock>
            <div className="space-y-5">
              <CardBlock>
                <Bar className="h-4 w-28" />
                <div className="mt-4 space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index}>
                      <div className="mb-1.5 flex justify-between gap-3">
                        <Bar className="h-2.5 w-24" />
                        <Bar className="h-2.5 w-8" />
                      </div>
                      <Bar className="h-1.5 w-full rounded-full" />
                    </div>
                  ))}
                </div>
              </CardBlock>
              <CardBlock>
                <Bar className="h-4 w-24" />
                <Bar className="mt-4 h-24 w-full rounded-xl" />
              </CardBlock>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
