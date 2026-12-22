/**
 * Calendar arithmetic on bare ISO date strings (YYYY-MM-DD).
 *
 * Everything here treats the string as a calendar date with no time and no
 * zone, and does the arithmetic in UTC. That is deliberate: the academy runs on
 * Israel time, so the anchor always comes from israelToday(), but once a date
 * is a string, parsing it in the machine's local zone would shift it for anyone
 * west of Israel and would let a DST transition swallow or repeat a day.
 *
 * Kept apart from lib/utils/date.ts, which formats for a human in the viewer's
 * locale and timezone. Mixing the two is where date bugs come from.
 */

/** Days forward (or back, for a negative delta). */
export function addDays(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Signed day count from one date to another: negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}

/** "2026-08-06" becomes "6.8" — how the date reads in Hebrew shorthand. */
export function shortDate(date: string): string {
  const [, month, day] = date.split("-");
  return `${Number(day)}.${Number(month)}`;
}

/** shortDate() with the year added when it is not `today`'s: "20.1.2027". */
export function shortDateIn(date: string, today: string): string {
  const year = date.slice(0, 4);
  return year === today.slice(0, 4) ? shortDate(date) : `${shortDate(date)}.${year}`;
}

/** shortDate() with its year: "20.1.2027". */
export function shortDateYear(date: string): string {
  return `${shortDate(date)}.${date.slice(0, 4)}`;
}

/** Two days as a span, the year said once when they share it: "1.7 עד 10.10.2026". */
export function shortSpan(from: string, to: string): string {
  const start = from.slice(0, 4) === to.slice(0, 4) ? shortDate(from) : shortDateYear(from);
  return `${start} עד ${shortDateYear(to)}`;
}

/**
 * "2026-12-07" becomes "07/12/2026", how a date field reads in Israel; null for
 * an empty, partial or impossible value. The browser's own date control draws
 * its text in the browser's language (MM/DD/YYYY in an English browser), so
 * date fields show this instead.
 */
export function fieldDate(date: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const [, year, month, day] = match;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== date) return null;
  return `${day}/${month}/${year}`;
}
