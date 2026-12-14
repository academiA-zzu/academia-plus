import { requireRole } from "@/lib/auth";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import { AttendanceRing } from "@/components/AttendanceRing";
import { AttendanceForm } from "./AttendanceForm";
import { AbsenceChart, type AbsenceRow } from "./AbsenceChart";
import {
  combineStats,
  getAdjustedStats,
  sessionsToThreshold,
} from "@/lib/attendance-adjusted";
import { InfoCard } from "@/components/InfoCard";
import { getLocale } from "@/lib/locale";
import { getContact } from "@/lib/student-records";
import { dateLocale, translate } from "@/lib/i18n";

export default async function AttendancePage() {
  const { supabase, user, profile } = await requireRole("student");
  const contact = await getContact(supabase, user.id);
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const [{ data: stats }, { data: history }] = await Promise.all([
    supabase
      .from("attendance_stats")
      .select("sessions_held, sessions_attended, percentage, below_threshold")
      .eq("student_id", user.id)
      .maybeSingle(),
    supabase
      .from("attendance")
      .select(
        "id, status, marked_at, location_state, distance_metres, sessions(session_date, topic, classes(code, name))",
      )
      .eq("student_id", user.id)
      .order("marked_at", { ascending: false })
      .limit(30),
  ]);

  // Per class, adjusted for approved leave: a closed session inside an
  // approved leave range is excused and leaves the denominator.
  const [adjustedRows, { data: classRows }] = await Promise.all([
    getAdjustedStats(supabase, user.id),
    supabase.from("classes").select("id, code, name"),
  ]);

  const classNames = new Map(
    (classRows ?? []).map((c) => [c.id as string, `${c.code} · ${c.name}`]),
  );

  const chartRows: AbsenceRow[] = adjustedRows
    .filter((row) => row.countedHeld > 0 || row.excused > 0)
    .map((row) => ({
      label: classNames.get(row.classId) ?? "Class",
      attended: row.attended,
      missed: row.missed,
      excused: row.excused,
    }))
    .sort((a, b) => b.missed - a.missed || a.label.localeCompare(b.label));

  const overall = combineStats(adjustedRows);
  const toThreshold = sessionsToThreshold(overall);

  const pct = overall.percentage;
  const below = overall.below;
  const missed = overall.missed;

  return (
    <StudentShell
      profile={profile}
      current="/student/attendance"
      title={t("Attendance")}
      subtitle={t(
        "Mark today's class with the rotating code, and keep your own record above 75%.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card title={t("Mark today's class")}>
          <AttendanceForm avatarUrl={contact.avatar_url ?? null} />
        </Card>

        <div className="space-y-4">
          <Card title={t("Your record")}>
            {pct === null ? (
              <EmptyState title={t("No sessions yet")}>
                {t("Your percentage appears after the first recorded class.")}
              </EmptyState>
            ) : (
              <>
                <div className="flex items-center gap-5">
                  <AttendanceRing percentage={pct} below={below} size={120} />
                  <div>
                    <p className="display text-[15px] font-semibold text-[#0f172a]">
                      {below
                        ? t("Below the threshold")
                        : t("Above the threshold")}
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#64748b]">
                      {t("{a} attended · {m} missed · {h} held", {
                        a: overall.attended,
                        m: missed,
                        h: overall.countedHeld,
                      })}
                    </p>
                    <div className="mt-2">
                      {below ? (
                        <Badge tone="bad">{t("Action needed")}</Badge>
                      ) : (
                        <Badge tone="good">{t("Exam eligible")}</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-3.5 py-3">
                  <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.12em] text-[#64748b]">
                    <span>0%</span>
                    <span className="text-[#b45309]">{t("75% required")}</span>
                    <span>100%</span>
                  </div>
                  <div className="relative mt-1.5 h-2 rounded-full bg-[#e9edf1]">
                    <div
                      className={`h-2 rounded-full ${
                        below ? "bg-red-500" : "bg-[#1d4ed8]"
                      }`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                    <span
                      aria-hidden
                      className="absolute -top-1 h-4 w-[2px] rounded bg-[#b45309]"
                      style={{ left: "75%" }}
                    />
                  </div>
                </div>
                {below ? (
                  <p className="mt-3 text-[11.5px] leading-relaxed text-[#92400e]">
                    {toThreshold === 1
                      ? t("Attend the next session to reach 75%.")
                      : t("Attend the next {n} sessions to reach 75%.", {
                          n: toThreshold,
                        })}
                  </p>
                ) : null}
                {overall.excused > 0 ? (
                  <p className="mt-2 text-[11.5px] leading-relaxed text-[#15803d]">
                    {t(
                      "{n} sessions are excused by your approved leave and do not lower your percentage.",
                      { n: overall.excused },
                    )}
                  </p>
                ) : null}
              </>
            )}
          </Card>

          <InfoCard title={t("How marking works")}>
            <ol className="space-y-3">
              {[
                t(
                  "Your teacher shows a 6-digit code that changes every 30 seconds.",
                ),
                t("The code confirms you are in the right session."),
                t(
                  "Your location is read once, to check the 150 m classroom geofence.",
                ),
                t(
                  "Outside the fence is flagged for the teacher, never rejected silently.",
                ),
              ].map((line, index) => (
                <li key={line} className="flex gap-3">
                  <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#d5dae1] text-[10px] font-semibold text-[#92400e]">
                    {index + 1}
                  </span>
                  <span className="text-[12px] leading-relaxed text-[#475569]">
                    {line}
                  </span>
                </li>
              ))}
            </ol>
          </InfoCard>
        </div>
      </div>

      {chartRows.length > 0 ? (
        <div className="mt-4">
          <Card title={t("Absences by class")}>
            <AbsenceChart rows={chartRows} t={t} />
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              {t(
                "Counted per class from closed sessions only: attended is blue, missed is red — including a session you never marked. A session still open is not counted yet.",
              )}
            </p>
          </Card>
        </div>
      ) : null}

      <div className="mt-4">
        <Card
          title={t("History")}
          action={
            <span className="text-[10.5px] text-[#64748b]">
              {t("Last 30 records")}
            </span>
          }
        >
          {!history || history.length === 0 ? (
            <EmptyState title={t("Nothing recorded yet")}>
              {t(
                "Each class you mark will appear here with its verification state.",
              )}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#eef0f3]">
              {history.map((row) => {
                const session = row.sessions as unknown as {
                  session_date: string;
                  topic: string | null;
                  classes: { code: string; name: string } | null;
                } | null;
                const tone =
                  row.location_state === "verified"
                    ? "good"
                    : row.location_state === "outside"
                      ? "bad"
                      : "neutral";
                const label =
                  row.location_state === "verified"
                    ? t("Verified")
                    : row.location_state === "outside"
                      ? `${t("Outside")}${
                          row.distance_metres
                            ? ` · ${row.distance_metres} m`
                            : ""
                        }`
                      : t(
                          row.status.charAt(0).toUpperCase() +
                            row.status.slice(1),
                        );
                return (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-[#1e293b]">
                        {session?.classes?.code ?? t("Class")} ·{" "}
                        {session?.topic ?? t("Session")}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748b]">
                        {session?.session_date} ·{" "}
                        {new Date(row.marked_at).toLocaleTimeString(
                          dateLocale(locale),
                          {
                            timeZone: "Asia/Shanghai",
                            hour: "2-digit",
                            minute: "2-digit",
                          },
                        )}
                      </p>
                    </div>
                    <Badge tone={tone}>{label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </StudentShell>
  );
}
