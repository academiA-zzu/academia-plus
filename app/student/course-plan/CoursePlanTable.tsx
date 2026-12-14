"use client";

import { useMemo, useState } from "react";
import {
  coursePlanCredits,
  type CoursePlanEntry,
  type CoursePlanStatus,
} from "@/lib/zzu-data";
import { useT } from "@/components/LocaleProvider";

const statusStyle: Record<CoursePlanStatus, string> = {
  completed: "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]",
  taking: "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  pending: "border-[#e5e7eb] bg-[#f7f5ef] text-[#64748b]",
};

const dotStyle: Record<CoursePlanStatus, string> = {
  completed: "bg-[#16a34a]",
  taking: "bg-[#1d4ed8]",
  pending: "bg-[#c0b69f]",
};

/**
 * The programme checklist, grouped by the semester the university suggests.
 * Filtering happens in the browser because the whole plan is small; codes and
 * credits come straight from the programme table.
 */
export function CoursePlanTable({ courses }: { courses: CoursePlanEntry[] }) {
  const t = useT();
  const [filter, setFilter] = useState<"all" | CoursePlanStatus>("all");

  const visible = useMemo(
    () =>
      filter === "all" ? courses : courses.filter((c) => c.status === filter),
    [courses, filter],
  );

  const semesters = useMemo(() => {
    const groups = new Map<number, CoursePlanEntry[]>();
    for (const course of visible) {
      const list = groups.get(course.semester) ?? [];
      list.push(course);
      groups.set(course.semester, list);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [visible]);

  const tabs = [
    { key: "all", label: t("All courses"), count: courses.length },
    {
      key: "completed",
      label: t("Completed"),
      count: courses.filter((c) => c.status === "completed").length,
    },
    {
      key: "taking",
      label: t("In progress"),
      count: courses.filter((c) => c.status === "taking").length,
    },
    {
      key: "pending",
      label: t("Not yet taken"),
      count: courses.filter((c) => c.status === "pending").length,
    },
  ] as const;

  const statusLabel = (status: CoursePlanStatus) =>
    status === "completed"
      ? t("Completed")
      : status === "taking"
        ? t("Taking")
        : t("Not yet taken");

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            aria-pressed={filter === tab.key}
            className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
              filter === tab.key
                ? "bg-[#0b1526] text-white"
                : "border border-[#e5e7eb] bg-white text-[#64748b] hover:border-[#cbd5e1]"
            }`}
          >
            {tab.label}
            <span
              className={`ml-1.5 tabular text-[10px] ${
                filter === tab.key ? "text-white/55" : "text-[#64748b]"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {semesters.map(([semester, rows]) => {
          const status = rows.every((c) => c.status === "completed")
            ? "completed"
            : rows.some((c) => c.status === "taking")
              ? "taking"
              : "pending";

          return (
            <section key={semester}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-[13px] font-semibold text-[#0f172a]">
                    {t("Semester {n}", { n: semester })}
                  </h3>
                  <span className="text-[11px] text-[#64748b]">
                    {t(
                      rows.length === 1
                        ? "{n} course · {c} credits"
                        : "{n} courses · {c} credits",
                      {
                        n: rows.length,
                        c: coursePlanCredits(rows),
                      },
                    )}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusStyle[status]}`}
                >
                  <span
                    aria-hidden
                    className={`h-1 w-1 rounded-full ${dotStyle[status]}`}
                  />
                  {statusLabel(status)}
                </span>
              </div>

              <ul className="overflow-hidden rounded-xl border border-[#e8ebef] divide-y divide-[#eef0f3]">
                {rows.map((course) => (
                  <li
                    key={course.code}
                    className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 sm:grid-cols-[64px_1fr_54px_118px]"
                  >
                    <span className="tabular hidden text-[11px] text-[#64748b] sm:block">
                      {course.code}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                        {course.name}
                      </p>
                      {course.school ? (
                        <p className="truncate text-[10.5px] text-[#64748b]">
                          {course.school}
                        </p>
                      ) : null}
                    </div>
                    <p className="tabular hidden text-center text-[12px] text-[#475569] sm:block">
                      {course.credit}
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <span className="tabular text-[11px] text-[#64748b] sm:hidden">
                        {course.credit} {t("credits")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusStyle[course.status]}`}
                      >
                        <span
                          aria-hidden
                          className={`h-1 w-1 rounded-full ${dotStyle[course.status]}`}
                        />
                        {statusLabel(course.status)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
