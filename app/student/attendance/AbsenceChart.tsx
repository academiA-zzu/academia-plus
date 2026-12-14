export type AbsenceRow = {
  label: string;
  attended: number;
  missed: number;
  /** Sessions covered by approved leave: shown, never counted as missed. */
  excused?: number;
};

export type Translate = (
  source: string,
  vars?: Record<string, string | number>,
) => string;

/**
 * Absences by class, drawn from the student's own attendance rows.
 *
 * Plain bars rather than a chart library: the numbers are small, the labels
 * matter more than the axis, and there is nothing to download on a phone.
 * "Missed" counts absent only — an excused absence is shown separately in the
 * history, not punished here.
 *
 * Every count is wrapped in <bdi> so that in Arabic the number stays with its
 * own word instead of being reordered across the "·" separator.
 */
export function AbsenceChart({
  rows,
  t,
}: {
  rows: AbsenceRow[];
  t: Translate;
}) {
  const widest = Math.max(
    1,
    ...rows.map((r) => r.attended + r.missed + (r.excused ?? 0)),
  );

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const total = row.attended + row.missed;
        const missedWidth = (row.missed / widest) * 100;
        const attendedWidth = (row.attended / widest) * 100;
        const missedText = t("{m} missed", { m: row.missed });
        const attendedText = t("{a} attended", { a: row.attended });

        return (
          <div key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[12px] font-medium text-[#1e293b]">
                {row.label}
              </p>
              <p className="shrink-0 text-[11px] text-[#64748b]">
                <bdi
                  className={
                    row.missed > 0 ? "font-semibold text-[#b91c1c]" : ""
                  }
                >
                  {missedText}
                </bdi>
                <span aria-hidden="true"> · </span>
                <bdi>{attendedText}</bdi>
              </p>
            </div>
            <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-[#eef1f5]">
              <div
                className="h-full bg-[#1d4ed8]"
                style={{ width: `${attendedWidth}%` }}
                title={attendedText}
              />
              <div
                className="h-full bg-[#ef4444]"
                style={{ width: `${missedWidth}%` }}
                title={missedText}
              />
            </div>
            <p className="mt-1 text-[10px] text-[#64748b]">
              {t(total === 1 ? "{n} session held" : "{n} sessions held", {
                n: total,
              })}
              {row.excused
                ? ` · ${t("{n} excused by approved leave", { n: row.excused })}`
                : ""}
            </p>
          </div>
        );
      })}

      <div className="flex items-center gap-4 pt-1 text-[10.5px] text-[#64748b]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" /> {t("Attended")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> {t("Missed")}
        </span>
      </div>
    </div>
  );
}
