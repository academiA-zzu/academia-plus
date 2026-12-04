"use client";

import { useMemo, useState } from "react";
import type { CalendarEvent } from "@/lib/zzu-data";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

/**
 * A real month calendar for the official university calendar. Events are
 * painted on their dates, holidays are tinted, and the routine can be added
 * later without changing the grid.
 */
export function AcademicCalendar({ events }: { events: CalendarEvent[] }) {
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

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
          }
          className="rounded-lg border border-slate-300 px-3 py-1 text-xs"
        >
          ←
        </button>
        <p className="text-sm font-semibold">
          {month.toLocaleString([], { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
          }
          className="rounded-lg border border-slate-300 px-3 py-1 text-xs"
        >
          →
        </button>
      </div>

      <p className="mb-3 text-xs text-slate-500">
        Semester: 7 September 2026 – 15 January 2027 · 19 weeks
      </p>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase text-slate-500">
        {weekdays.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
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

          return (
            <div
              key={key}
              title={dayEvents.map((e) => e.title).join("\n")}
              className={`min-h-[62px] rounded-lg border p-1 text-left ${
                key === today
                  ? "border-[#0b4a8f] bg-blue-50"
                  : holiday
                    ? "border-red-100 bg-red-50"
                    : exam
                      ? "border-amber-100 bg-amber-50"
                      : "border-slate-100 bg-white"
              } ${otherMonth ? "opacity-40" : ""}`}
            >
              <p className="text-xs font-medium">{date.getDate()}</p>
              {dayEvents.slice(0, 2).map((e) => (
                <p
                  key={e.title}
                  className={`mt-0.5 truncate text-[10px] ${
                    e.kind === "holiday" ? "text-red-600" : "text-slate-600"
                  }`}
                >
                  {e.title}
                </p>
              ))}
              {dayEvents.length > 2 ? (
                <p className="text-[10px] text-slate-400">
                  +{dayEvents.length - 2}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Red = holiday · Amber = review/exam · Blue = today. Hover a date for the
        full event.
      </p>
    </div>
  );
}
