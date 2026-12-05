/**
 * Attendance ring. The number in the middle is the exact percentage; the arc
 * only ever shows the first 100% so a data error cannot draw outside the dial.
 */
"use client";

import { useT } from "@/components/LocaleProvider";

export function AttendanceRing({
  percentage,
  below,
  size = 108,
  label = true,
}: {
  percentage: number;
  below?: boolean;
  size?: number;
  label?: boolean;
}) {
  const t = useT();
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(Math.max(percentage, 0), 100) / 100) * circumference;
  const color = below ? "#dc2626" : "#0b3f73";

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${t("Attendance")} ${percentage.toFixed(2)} %`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#eeeae1"
          strokeWidth="7"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          className="transition-[stroke-dasharray] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`tabular display text-[19px] font-semibold leading-none ${
            below ? "text-red-600" : "text-[#14253d]"
          }`}
        >
          {percentage.toFixed(1)}
          <span className="text-[11px]">%</span>
        </span>
        {label ? (
          <span className="mt-0.5 text-[8.5px] uppercase tracking-[0.14em] text-[#98917f]">
            {t("attendance")}
          </span>
        ) : null}
      </span>
    </div>
  );
}
