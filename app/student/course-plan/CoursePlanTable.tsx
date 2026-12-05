"use client";

import { useMemo, useState } from "react";
import type { CoursePlanEntry } from "@/lib/zzu-data";
import { useT } from "@/components/LocaleProvider";

/**
 * The programme checklist. Filtering happens in the browser because the whole
 * plan is small; the credits come straight from the department's export.
 */
export function CoursePlanTable({ courses }: { courses: CoursePlanEntry[] }) {
  const t = useT();
  const [filter, setFilter] = useState<"all" | "taking" | "pending">("all");

  const visible = useMemo(
    () =>
      filter === "all" ? courses : courses.filter((c) => c.status === filter),
    [courses, filter],
  );

  const tabs = [
    { key: "all", label: t("All courses"), count: courses.length },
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
                ? "bg-[#082642] text-white"
                : "border border-[#e2ddd1] bg-white text-[#6b7280] hover:border-[#c8b98f]"
            }`}
          >
            {tab.label}
            <span
              className={`ml-1.5 tabular text-[10px] ${
                filter === tab.key ? "text-white/55" : "text-[#a99f8d]"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-[#eee9df]">
        <div className="hidden grid-cols-[1fr_84px_130px] border-b border-[#eee9df] bg-[#faf8f3] px-4 py-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#a99f8d] sm:grid">
          <span>{t("Course")}</span>
          <span className="text-center">{t("Credit")}</span>
          <span className="text-right">{t("Status")}</span>
        </div>
        <ul className="divide-y divide-[#f0ece3]">
          {visible.map((course) => (
            <li
              key={course.name}
              className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 sm:grid-cols-[1fr_84px_130px]"
            >
              <p className="min-w-0 truncate text-[12.5px] font-medium text-[#26364c]">
                {course.name}
              </p>
              <p className="tabular hidden text-center text-[12px] text-[#5c6a7a] sm:block">
                {course.credit}
              </p>
              <div className="flex items-center justify-end gap-2">
                <span className="tabular text-[11px] text-[#9a9181] sm:hidden">
                  {course.credit} {t("credits")}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    course.status === "taking"
                      ? "border-[#c9d8e8] bg-[#eef4fa] text-[#0b3f73]"
                      : "border-[#e2ddd1] bg-[#f7f5ef] text-[#8a8172]"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-1 w-1 rounded-full ${
                      course.status === "taking"
                        ? "bg-[#0b3f73]"
                        : "bg-[#c0b69f]"
                    }`}
                  />
                  {course.status === "taking"
                    ? t("Taking")
                    : t("Not yet taken")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-2.5 text-[10.5px] leading-relaxed text-[#9a9181]">
        {t(
          "Status and credits are copied from the department checklist. A course shows “Taking” only while it is enrolled this semester.",
        )}
      </p>
    </div>
  );
}
