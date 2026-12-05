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
  zzuCoursePlan,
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
    .select("semester, course_code, course_name, credit, prerequisite")
    .eq("university", profile.university ?? "")
    .eq("department", profile.department ?? "")
    .order("semester")
    .order("course_code");

  const hasDbPlan = !error && (plan?.length ?? 0) > 0;
  const useZzuFallback = !hasDbPlan && profile.university === ZZU_UNIVERSITY;

  const courses: CoursePlanEntry[] = hasDbPlan
    ? (plan ?? []).map((row) => ({
        name: row.course_name,
        credit: Number(row.credit ?? 0),
        status: "pending",
      }))
    : useZzuFallback
      ? zzuCoursePlan.courses
      : [];

  const required = useZzuFallback
    ? zzuCoursePlan.requiredCredits
    : courses.reduce((sum, c) => sum + c.credit, 0);
  const taking = courses
    .filter((c) => c.status === "taking")
    .reduce((sum, c) => sum + c.credit, 0);
  const passed = useZzuFallback ? zzuCoursePlan.passedCredits : 0;
  const progress = required > 0 ? Math.round((passed / required) * 100) : 0;

  return (
    <StudentShell
      profile={profile}
      current="/student/course-plan"
      title={t("Course plan")}
      subtitle={`${profile.university ?? t("University")} · ${
        profile.department ??
        (profile.university === ZZU_UNIVERSITY
          ? zzuCoursePlan.programme
          : t("department"))
      } · ${t("programme requirements")}`}
    >
      {courses.length === 0 ? (
        <Card title={t("Course plan")}>
          <EmptyState title={t("No course plan published")}>
            {t(
              "The plan needs the official semester course list for your department. It is not filled with guessed courses. [need from NK]",
            )}
          </EmptyState>
        </Card>
      ) : (
        <>
          <div className="rounded-[18px] border border-[#e6e1d6] bg-[#082642] p-5 text-white shadow-[0_20px_40px_-28px_rgba(8,38,66,0.8)] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d9bc7d]">
                  {t("Degree requirement")}
                </p>
                <p className="display mt-1.5 text-[22px] font-semibold">
                  {useZzuFallback
                    ? zzuCoursePlan.programme
                    : (profile.department ?? t("Programme"))}
                </p>
                <p className="mt-1 text-[11.5px] text-white/50">
                  {useZzuFallback
                    ? t("Department course checklist · Zhengzhou University")
                    : t("Published course plan")}
                </p>
              </div>
              <Badge tone="warn">
                {t("{n} of {m} credits passed", { n: passed, m: required })}
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
              {[
                [t("Required"), required, t("credits")],
                [t("Passed"), passed, t("credits")],
                [t("In progress"), taking, t("credits")],
              ].map(([label, value, unit]) => (
                <div key={String(label)}>
                  <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/40">
                    {label}
                  </p>
                  <p className="tabular display mt-1 text-[26px] font-semibold leading-none">
                    {value}
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/35">{unit}</p>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#d0a44a]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-white/40">
                {t("{n}% of required credits completed.", { n: progress })}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Card title={t("Programme courses")}>
              <CoursePlanTable courses={courses} />
            </Card>
          </div>

          {!hasDbPlan ? (
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#9a9181]">
              {t(
                "This plan is bundled from the department checklist until the same rows are added to the database. Semester placement is not shown because the checklist does not contain it.",
              )}
            </p>
          ) : null}
        </>
      )}
    </StudentShell>
  );
}
