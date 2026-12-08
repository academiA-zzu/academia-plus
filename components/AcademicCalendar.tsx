"use client";

import { useMemo, useState } from "react";
import type { CalendarEvent } from "@/lib/zzu-data";
import { useLocale, useT } from "@/components/LocaleProvider";
import { dateLocale } from "@/lib/i18n";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function iso(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * A real month calendar for the official university calendar. Events are
 * painted on their dates, holidays are tinted, and the routine can be added
 * later without changing the grid.
 */
export function AcademicCalendar({ events }: { events: CalendarEvent[] }) {
  const t = useT();
  const { locale } = useLocale();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [month]);

  const today = iso(new Date());
  const monthEvents = events.filter(
    (e) =>
      e.kind !== "semester" &&
      (e.ends_on ?? e.starts_on).slice(0, 7) >= iso(month).slice(0, 7) &&
      e.starts_on.slice(0, 7) <= iso(month).slice(0, 7),
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="display text-[16px] font-semibold text-[#0f172a]">
            {month.toLocaleString(dateLocale(locale), {
              month: "long",
              year: "numeric",
            })}
          </p>
          <p className="mt-0.5 text-[10.5px] text-[#64748b]">
            {t("Semester 7 Sep 2026 – 15 Jan 2027 · 19 weeks")}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={t("Previous month")}
            onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
            }
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#64748b] transition hover:bg-[#f6f3ec]"
          >
            ←
          </button>
          <button
            type="button"
            aria-label={t("Next month")}
            onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
            }
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#64748b] transition hover:bg-[#f6f3ec]"
          >
            →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
        {weekdays.map((d) => (
          <div key={d} className="py-1">
            {t(d)}
          </div>
        ))}
      </div>

      <div className="mt-0.5 grid grid-cols-7 gap-1">
        {cells.map((date) => {
          const key = iso(date);
          const dayEvents = events.filter(
            (e) =>
              e.kind !== "semester" &&
              key >= e.starts_on &&
              key <= (e.ends_on ?? e.starts_on),
          );
          const holiday = dayEvents.some((e) => e.kind === "holiday");
          const exam = dayEvents.some((e) => e.kind === "exam");
          const otherMonth = date.getMonth() !== month.getMonth();
          const isToday = key === today;

          return (
            <div
              key={key}
              title={dayEvents.map((e) => e.title).join("\n")}
              className={`min-h-[66px] rounded-lg border p-1.5 text-left transition ${
                isToday
                  ? "border-[#1d4ed8] bg-[#eff6ff]"
                  : holiday
                    ? "border-[#f0d3d3] bg-[#fdf3f3]"
                    : exam
                      ? "border-[#efdfbb] bg-[#fdf8ec]"
                      : "border-transparent hover:border-[#e5e7eb] hover:bg-[#f8fafc]"
              } ${otherMonth ? "opacity-35" : ""}`}
            >
              <p
                className={`tabular text-[11px] leading-none ${
                  isToday ? "font-semibold text-[#1d4ed8]" : "text-[#475569]"
                }`}
              >
                {date.getDate()}
              </p>
              {dayEvents.slice(0, 2).map((e) => (
                <p
                  key={e.title}
                  className={`mt-1 truncate text-[9.5px] leading-tight ${
                    e.kind === "holiday"
                      ? "text-[#a14a4a]"
                      : e.kind === "exam"
                        ? "text-[#92400e]"
                        : "text-[#64748b]"
                  }`}
                >
                  {e.title}
                </p>
              ))}
              {dayEvents.length > 2 ? (
                <p className="mt-0.5 text-[9px] text-[#64748b]">
                  +{dayEvents.length - 2} more
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#eef0f3] pt-3 text-[10px] text-[#64748b]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" /> {t("Today")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#d98b8b]" /> {t("Holiday")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#d9b56a]" />{" "}
          {t("Review / exam")}
        </span>
      </div>

      {monthEvents.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {monthEvents.map((e) => (
            <li key={e.title} className="flex gap-2.5 text-[11.5px]">
              <span
                aria-hidden
                className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                  e.kind === "holiday"
                    ? "bg-[#d98b8b]"
                    : e.kind === "exam"
                      ? "bg-[#d9b56a]"
                      : "bg-[#c9c2b2]"
                }`}
              />
              <span>
                <span className="font-medium text-[#334155]">{e.title}</span>
                <span className="ml-1.5 text-[#64748b]">
                  {e.starts_on.slice(5).replace("-", "/")}
                  {e.ends_on && e.ends_on !== e.starts_on
                    ? ` – ${e.ends_on.slice(5).replace("-", "/")}`
                    : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
