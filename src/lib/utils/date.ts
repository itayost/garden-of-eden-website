/**
 * Date formatting utilities
 * Centralized date formatting for consistent display across the app
 */

export const HEBREW_WEEKDAYS = [
  "יום ראשון",
  "יום שני",
  "יום שלישי",
  "יום רביעי",
  "יום חמישי",
  "יום שישי",
  "שבת",
] as const;

/**
 * Hebrew weekday name for an ISO YYYY-MM-DD date.
 * Parses at UTC midnight so a date-only string never shifts a day; pass a
 * date produced by israelToday() when "today" is meant.
 */
export function hebrewWeekday(isoDate: string): string {
  return HEBREW_WEEKDAYS[new Date(`${isoDate}T00:00:00Z`).getUTCDay()];
}

/** Shown in place of a date the database left empty. */
const MISSING_DATE = "-";

/**
 * Format date in Hebrew locale (he-IL)
 * Example output: "15 בינואר 2024"; a missing date renders as a dash.
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return MISSING_DATE;
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("he-IL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Format date in short format
 * Example output: "15/01/2024"
 */
export function formatDateShort(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Format date with time
 * Example output: "15 בינואר 2024, 14:30"
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return MISSING_DATE;
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("he-IL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** Hebrew has its own word for one and for two of these. */
const ONE_OR_TWO_HOURS: Record<number, string> = { 1: "שעה", 2: "שעתיים" };
const ONE_OR_TWO_DAYS: Record<number, string> = { 1: "יום", 2: "יומיים" };

/**
 * Format relative time (e.g., "לפני 3 דקות")
 */
export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "עכשיו";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return diffInMinutes === 1 ? "לפני דקה" : `לפני ${diffInMinutes} דקות`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `לפני ${ONE_OR_TWO_HOURS[diffInHours] ?? `${diffInHours} שעות`}`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `לפני ${ONE_OR_TWO_DAYS[diffInDays] ?? `${diffInDays} ימים`}`;
  }

  // Fall back to full date for older dates
  return formatDate(d);
}

/**
 * A bare YYYY-MM-DD day as DD/MM/YYYY. Read at noon UTC so no time zone moves
 * it to the day before or after.
 */
export function formatIsoDay(day: string): string {
  return formatDateShort(new Date(`${day}T12:00:00Z`));
}
