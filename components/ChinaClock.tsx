"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { dateLocale } from "@/lib/i18n";

/**
 * Zhengzhou time, ticking. The whole system runs on China Standard Time, so
 * the clock is stated plainly rather than left to the device's own zone.
 */
export function ChinaClock({ className = "" }: { className?: string }) {
  const { locale } = useLocale();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const time = now
    ? now.toLocaleTimeString(dateLocale(locale), {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--:--";

  const day = now
    ? now.toLocaleDateString(dateLocale(locale), {
        timeZone: "Asia/Shanghai",
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : "";

  return (
    <span className={`tabular ${className}`} suppressHydrationWarning>
      {day}
      <span className="mx-1.5 text-current/30">·</span>
      {time} <span className="text-[10px] uppercase tracking-wider">CST</span>
    </span>
  );
}
