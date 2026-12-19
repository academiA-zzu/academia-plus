export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="app-canvas flex min-h-screen items-center justify-center px-6"
    >
      <span role="status" className="sr-only">
        Loading
      </span>
      <div className="w-full max-w-sm text-center">
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff]" />
          <span
            dir="ltr"
            className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgba(29,78,216,0.85)]"
          >
            A+
          </span>
        </div>
        <p className="mt-5 text-[15px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          AcademiA+
        </p>
        <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#7b8aa0]">
          Smart Campus Student Support
        </p>
        <div className="mx-auto mt-5 h-1 w-44 overflow-hidden rounded-full bg-[#e6ebf3]">
          <div className="skeleton h-full w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
