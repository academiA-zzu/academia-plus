export type AbsenceRow = {
  label: string;
  attended: number;
  missed: number;
  /** Sessions covered by approved leave: shown, never counted as missed. */
  excused?: number;
};

/**
 * Absences by class, drawn from the student's own attendance rows.
 *
 * Plain bars rather than a chart library: the numbers are small, the labels
 * matter more than the axis, and there is nothing to download on a phone.
 * "Missed" counts absent only — an excused absence is shown separately in the
 * history, not punished here.
 */
export function AbsenceChart({ rows }: { rows: AbsenceRow[] }) {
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

        return (
          <div key={row.label}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-[12px] font-medium text-[#1e293b]">
                {row.label}
              </p>
              <p className="shrink-0 text-[11px] text-[#64748b]">
                <span
                  className={
                    row.missed > 0 ? "font-semibold text-[#b91c1c]" : ""
                  }
                >
                  {row.missed} missed
                </span>
                <span className="text-[#64748b]"> · </span>
                {row.attended} attended
              </p>
            </div>
            <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-[#eef1f5]">
              <div
                className="h-full bg-[#1d4ed8]"
                style={{ width: `${attendedWidth}%` }}
                title={`${row.attended} attended`}
              />
              <div
                className="h-full bg-[#ef4444]"
                style={{ width: `${missedWidth}%` }}
                title={`${row.missed} missed`}
              />
            </div>
            <p className="mt-1 text-[10px] text-[#64748b]">
              {total} sessions held
              {row.excused ? ` · ${row.excused} excused by approved leave` : ""}
            </p>
          </div>
        );
      })}

      <div className="flex items-center gap-4 pt-1 text-[10.5px] text-[#64748b]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" /> Attended
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> Missed
        </span>
      </div>
    </div>
  );
}
