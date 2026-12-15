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
  // Start from the render instant instead of null: the header used to read
  // "--:-- CST" for the first few seconds while the effect ran, which looked
  // like a broken clock on every page load. The server's instant is printed in
  // the HTML and the tick corrects it 30 seconds later; the mismatch is
  // suppressed because a clock is expected to be ahead of its own cache.
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const time = now.toLocaleTimeString(dateLocale(locale), {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
  });

  const day = now.toLocaleDateString(dateLocale(locale), {
    timeZone: "Asia/Shanghai",
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <span className={`tabular ${className}`} suppressHydrationWarning>
      {day}
      <span className="mx-1.5 text-current/30">·</span>
      {time} <span className="text-[10px] uppercase tracking-wider">CST</span>
    </span>
  );
}
