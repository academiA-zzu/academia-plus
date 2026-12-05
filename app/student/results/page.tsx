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
              className="text-[11px] font-medium text-[#0b3f73] underline decoration-[#c9d8e8] underline-offset-2"
            >
              {t("Download marksheet")}
            </a>
          }
        >
          {!rows || rows.length === 0 ? (
            <EmptyState title={t("No results published yet")}>
              {t(
                "Results are not invented here. They will appear after your university provides the official records. [need from NK]",
              )}
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#eee9df] text-[9.5px] uppercase tracking-[0.14em] text-[#a99f8d]">
                    <th className="pb-2 pr-2 font-semibold">{t("Course")}</th>
                    <th className="pb-2 pr-2 font-semibold">{t("Credit")}</th>
                    <th className="pb-2 pr-2 font-semibold">{t("Score")}</th>
                    <th className="pb-2 font-semibold">{t("Grade")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0ece3]">
                  {rows.map((r) => (
                    <tr key={`${r.semester}-${r.course_code}`}>
                      <td className="py-2.5 pr-2">
                        <p className="font-medium text-[#26364c]">
                          {r.course_name}
                        </p>
                        <p className="text-[10.5px] text-[#9a9181]">
                          {r.course_code} · {r.semester}
                        </p>
                      </td>
                      <td className="tabular py-2.5 pr-2 text-[#5c6a7a]">
                        {r.credit ?? "—"}
                      </td>
                      <td className="tabular py-2.5 pr-2 font-medium text-[#26364c]">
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
          <p className="text-[12.5px] leading-relaxed text-[#66707d]">
            {t(
              "The marksheet is generated live from the same rows shown here. If the university has not published a result, the PDF says so instead of printing a blank grade.",
            )}
          </p>
          <dl className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#f0ece3] pb-2">
              <dt className="text-[11px] text-[#9a9181]">
                {t("Courses published")}
              </dt>
              <dd className="tabular text-[12.5px] font-medium text-[#26364c]">
                {rows?.length ?? 0}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-[#f0ece3] pb-2">
              <dt className="text-[11px] text-[#9a9181]">{t("Credits")}</dt>
              <dd className="tabular text-[12.5px] font-medium text-[#26364c]">
                {credits}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[11px] text-[#9a9181]">{t("Source")}</dt>
              <dd className="text-[11.5px] text-[#26364c]">
                {t("University record")}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/student/documents/marksheet"
              className="rounded-lg bg-[#0b3f73] px-3 py-2 text-[11.5px] font-medium text-white"
            >
              {t("Download marksheet PDF")}
            </a>
            <a
              href="/student/documents/certificate"
              className="rounded-lg border border-[#ddd7c9] px-3 py-2 text-[11.5px] font-medium text-[#5c6a7a]"
            >
              {t("Enrolment certificate")}
            </a>
          </div>
        </Card>
      </div>
    </StudentShell>
  );
}
