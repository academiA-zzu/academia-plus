/**
 * EMA's own mark: an E drawn as three strokes, with the small star that answers
 * a question. Used wherever EMA appears, so the assistant is recognisable
 * instead of sharing the generic chat icon.
 *
 * Server-safe on purpose — the dashboard renders it from a server component.
 */
export function EmaMark({
  size = 40,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
      className={className}
    >
      <defs>
        <linearGradient id="ema-mark-bg" x1="0" y1="0" x2="48" y2="48">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#ema-mark-bg)" />
      <path
        d="M16 14.5v19M16 14.5h12M16 24h8.5M16 33.5h12"
        stroke="#fff"
        strokeWidth="3.1"
        strokeLinecap="round"
      />
      <path
        d="M33.5 8.5l1.7 4.4 4.4 1.7-4.4 1.7-1.7 4.4-1.7-4.4-4.4-1.7 4.4-1.7z"
        fill="#fde68a"
      />
      <circle cx="36" cy="34.5" r="2.4" fill="#a5f3fc" />
    </svg>
  );
}
