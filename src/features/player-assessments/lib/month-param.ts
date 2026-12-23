import { HEBREW_MONTHS } from "@/lib/constants/hebrew-months";

export interface YearMonth {
  year: number;
  /** 1 to 12. */
  month: number;
}

/** How far back the month list goes. */
const MONTHS_BACK = 36;

/**
 * The month the list shows: `?month=` and `?year=` when they name one, the
 * running month otherwise. A month with no year is this year's.
 */
export function monthFromParams(month: number | null, year: number | null, today: string): YearMonth {
  const [thisYear, thisMonth] = today.split("-").map(Number);
  const known = month !== null && Number.isInteger(month) && month >= 1 && month <= 12;
  if (!known) return { year: thisYear, month: thisMonth };
  const validYear = year !== null && Number.isInteger(year) && year >= 2000 && year <= 2100;
  return { year: validYear ? year : thisYear, month };
}

export const monthKey = ({ year, month }: YearMonth) => `${year}-${String(month).padStart(2, "0")}`;

export function parseMonthKey(key: string): YearMonth {
  const [year, month] = key.split("-").map(Number);
  return { year, month };
}

export const monthLabel = ({ year, month }: YearMonth) => `${HEBREW_MONTHS[month - 1]} ${year}`;

/** The months to pick from, newest first; the shown one is always among them. */
export function monthOptions(today: string, shown: YearMonth): { value: string; label: string }[] {
  const [year, month] = today.split("-").map(Number);
  const keys = Array.from({ length: MONTHS_BACK }, (_, back) => {
    const index = year * 12 + (month - 1) - back;
    return monthKey({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  });
  const all = [...new Set([...keys, monthKey(shown)])].sort().reverse();
  return all.map((key) => ({ value: key, label: monthLabel(parseMonthKey(key)) }));
}
