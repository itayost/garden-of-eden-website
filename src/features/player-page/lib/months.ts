import { HEBREW_MONTHS } from "@/lib/constants/hebrew-months";

export interface MonthOf<T> {
  key: string;
  label: string;
  items: T[];
}

/** Rows by the month of their day ("2026-12-22"), in the order they came. */
export function byMonth<T>(rows: readonly T[], dayOf: (row: T) => string): MonthOf<T>[] {
  const keys = [...new Set(rows.map((row) => dayOf(row).slice(0, 7)))];
  return keys.map((key) => {
    const [year, month] = key.split("-");
    return {
      key,
      label: `${HEBREW_MONTHS[Number(month) - 1] ?? month} ${year}`,
      items: rows.filter((row) => dayOf(row).startsWith(key)),
    };
  });
}

/** The newest months that hold at least `rows` rows together: a month is never cut. */
export function wholeMonths<M extends MonthOf<unknown>>(months: readonly M[], rows: number): M[] {
  return months.filter((_, i) => months.slice(0, i).reduce((sum, m) => sum + m.items.length, 0) < rows);
}
