import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { CoursePlanTable } from "./CoursePlanTable";
import {
  ZZU_UNIVERSITY,
  coursePlanCredits,
  planStatus,
  zzuCoursePlan,
  type CoursePlanCourse,
  type CoursePlanEntry,
} from "@/lib/zzu-data";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function CoursePlanPage() {
  const { supabase, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const { data: plan, error } = await supabase
    .from("course_plan")
    .select("semester, course_code, course_name, credit")
    .eq("university", profile.university ?? "")
    .eq("department", profile.department ?? "")
    .order("semester")
    .order("course_code");

  const isZzu = profile.university === ZZU_UNIVERSITY;
  // NK's cohort: semesters 1–4 are finished, Autumn 2026 is semester 5. Other
  // universities get no assumed semester, so nothing is marked complete there.
  const currentSemester = isZzu ? zzuCoursePlan.currentSemester : null;

  const hasDbPlan = !error && (plan?.length ?? 0) > 0;
  const useZzuFallback = !hasDbPlan && isZzu;

  // The teaching school is not a column in course_plan, so for ZZU it is read
  // back from the same programme table the rows were seeded from, by code.
  const schools = new Map(zzuCoursePlan.courses.map((c) => [c.code, c.school]));

  let source: CoursePlanCourse[] = [];
  if (hasDbPlan) {
    source = (plan ?? []).map((row) => ({
      code: row.course_code as string,
      name: row.course_name as string,
      credit: Number(row.credit ?? 0),
      semester: Number.parseInt(String(row.semester), 10) || 0,
      school: schools.get(row.course_code as string) ?? "",
    }));
  } else if (useZzuFallback) {
    source = zzuCoursePlan.courses;
  }

  const courses: CoursePlanEntry[] = source
    .map((course) => ({
      ...course,
      status: planStatus(course.semester, currentSemester),
    }))
    .sort((a, b) => a.semester - b.semester || a.code.localeCompare(b.code));

  const required = coursePlanCredits(courses);
  const passed = coursePlanCredits(
    courses.filter((c) => c.status === "completed"),
  );
  const taking = coursePlanCredits(
    courses.filter((c) => c.status === "taking"),
  );
  const progress = required > 0 ? Math.round((passed / required) * 100) : 0;

  return (
    <StudentShell
      profile={profile}
      current="/student/course-plan"
      title={t("Course plan")}
      subtitle={`${profile.university ?? t("University")} · ${
        profile.department ??
        (isZzu ? zzuCoursePlan.programme : t("department"))
      } · ${t("programme requirements")}`}
    >
      {courses.length === 0 ? (
        <Card title={t("Course plan")}>
          <EmptyState title={t("No course plan published")}>
            {t(
              "The plan needs the official semester course list for your department. Nothing is filled in with guessed courses.",
            )}
          </EmptyState>
        </Card>
      ) : (
        <>
          <div className="rounded-[18px] border border-[#e5e7eb] bg-[#0b1526] p-5 text-white shadow-[0_20px_40px_-28px_rgba(8,38,66,0.8)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#93c5fd]">
                  {t("Degree requirement")}
                </p>
                <p className="display mt-1.5 text-[22px] font-semibold">
                  {isZzu
                    ? zzuCoursePlan.programme
                    : (profile.department ?? t("Programme"))}
                </p>
                <p className="mt-1 text-[11.5px] text-white/50">
                  {currentSemester
                    ? t("Semester {n} of 8 · Autumn 2026", {
                        n: currentSemester,
                      })
                    : t("Published course plan")}
                </p>
              </div>
              <Badge tone="warn">
                {t("{n} of {m} credits completed", { n: passed, m: required })}
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              {[
                [t("Required"), required, t("credits")],
                [t("Completed"), passed, t("credits")],
                [t("In progress"), taking, t("credits")],
              ].map(([label, value, unit]) => (
                <div key={String(label)}>
                  <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/60">
                    {label}
                  </p>
                  <p className="tabular display mt-1 text-[26px] font-semibold leading-none">
                    {value}
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/55">{unit}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#f59e0b]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-white/60">
                {t("{n}% of required credits completed.", { n: progress })}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Card title={t("Programme courses")}>
              <CoursePlanTable courses={courses} />
            </Card>
          </div>

          <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
            {t(
              "A semester is marked completed because it is before your current semester — no marks are shown here, and none are invented. Grades appear on the Results page once the university publishes them.",
            )}
          </p>
        </>
      )}
    </StudentShell>
  );
}
