import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function ResultsPage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const { data: results, error } = await supabase
    .from("results")
    .select("semester, course_code, course_name, credit, score, grade")
    .eq("student_id", user.id)
    .order("semester")
    .order("course_code");

  const rows = error ? null : results;
  const credits = (rows ?? []).reduce(
    (sum, row) => sum + Number(row.credit ?? 0),
    0,
  );

  return (
    <StudentShell
      profile={profile}
      current="/student/results"
      title={t("Results")}
      subtitle={t(
        "Published semester results. Nothing is shown until the university supplies the data.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card
          title={t("Published results")}
          action={
            <a
              href="/student/documents/marksheet"
              className="text-[11px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
            >
              {t("Download marksheet")}
            </a>
          }
        >
          {!rows || rows.length === 0 ? (
            <EmptyState title={t("No results published yet")}>
              {t(
                "Results are not invented here. They appear once your university publishes the official records.",
              )}
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#e8ebef] text-[9.5px] uppercase tracking-[0.14em] text-[#94a3b8]">
                    <th className="pb-2 pr-2 font-semibold">{t("Course")}</th>
                    <th className="pb-2 pr-2 font-semibold">{t("Credit")}</th>
                    <th className="pb-2 pr-2 font-semibold">{t("Score")}</th>
                    <th className="pb-2 font-semibold">{t("Grade")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0f3]">
                  {rows.map((r) => (
                    <tr key={`${r.semester}-${r.course_code}`}>
                      <td className="py-2.5 pr-2">
                        <p className="font-medium text-[#1e293b]">
                          {r.course_name}
                        </p>
                        <p className="text-[10.5px] text-[#8a94a3]">
                          {r.course_code} · {r.semester}
                        </p>
                      </td>
                      <td className="tabular py-2.5 pr-2 text-[#475569]">
                        {r.credit ?? "—"}
                      </td>
                      <td className="tabular py-2.5 pr-2 font-medium text-[#1e293b]">
                        {r.score ?? "—"}
                      </td>
                      <td className="py-2.5">
                        <Badge tone={r.grade ? "info" : "neutral"}>
                          {r.grade ?? t("Pending")}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={t("Transcript")}>
          <p className="text-[12.5px] leading-relaxed text-[#475569]">
            {t(
              "The marksheet is generated live from the same rows shown here. If the university has not published a result, the PDF says so instead of printing a blank grade.",
            )}
          </p>
          <dl className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#eef0f3] pb-2">
              <dt className="text-[11px] text-[#8a94a3]">
                {t("Courses published")}
              </dt>
              <dd className="tabular text-[12.5px] font-medium text-[#1e293b]">
                {rows?.length ?? 0}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#eef0f3] pb-2">
              <dt className="text-[11px] text-[#8a94a3]">{t("Credits")}</dt>
              <dd className="tabular text-[12.5px] font-medium text-[#1e293b]">
                {credits}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[11px] text-[#8a94a3]">{t("Source")}</dt>
              <dd className="text-[11.5px] text-[#1e293b]">
                {t("University record")}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/student/documents/marksheet"
              className="rounded-lg bg-[#1d4ed8] px-3 py-2 text-[11.5px] font-medium text-white"
            >
              {t("Download marksheet PDF")}
            </a>
            <a
              href="/student/documents/certificate"
              className="rounded-lg border border-[#e2e8f0] px-3 py-2 text-[11.5px] font-medium text-[#475569]"
            >
              {t("Enrolment certificate")}
            </a>
          </div>
        </Card>
      </div>
    </StudentShell>
  );
}
