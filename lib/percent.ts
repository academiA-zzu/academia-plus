/**
 * Attendance percentage formatting.
 *
 * SRS FR-7.1: an attendance percentage is shown with exactly one decimal
 * place, so 50 prints as "50.0 %". This is display only — the stored view keeps
 * two decimals and `lib/attendance-adjusted.ts` keeps its own rounding, so no
 * calculated value changes.
 */
export function formatPercent(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "—";
  return numeric.toFixed(1);
}
