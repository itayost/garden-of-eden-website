import { MAX_CARD_DAYS } from "./adjustment";

/**
 * How long a plan product stays valid. Stored as plan_products.duration_days;
 * staff choose it in months, weeks or days, and every screen names it the
 * same way through validityLabel(). A month is 30 days, as the monthly
 * subscription (30) and the 4 month term (120) have always been sold.
 */
export const MONTH_DAYS = 30;

export type ValidityUnit = "months" | "weeks" | "days";

export interface Validity {
  amount: number;
  unit: ValidityUnit;
}

export const VALIDITY_UNIT_LABELS: Record<ValidityUnit, string> = {
  months: "חודשים",
  weeks: "שבועות",
  days: "ימים",
};

const UNIT_DAYS: Record<ValidityUnit, number> = { months: MONTH_DAYS, weeks: 7, days: 1 };

/** The unit a stored length reads best in: whole months, else whole weeks, else days. */
export function validityParts(days: number): Validity {
  if (days % MONTH_DAYS === 0) return { amount: days / MONTH_DAYS, unit: "months" };
  if (days % 7 === 0) return { amount: days / 7, unit: "weeks" };
  return { amount: days, unit: "days" };
}

export function validityDays(validity: Validity): number {
  return validity.amount * UNIT_DAYS[validity.unit];
}

/** Why a chosen length cannot be saved, or null. */
export function validityProblem(validity: Validity): string | null {
  if (!Number.isInteger(validity.amount) || validity.amount < 1) return "נדרש תוקף במספר שלם";
  if (validityDays(validity) > MAX_CARD_DAYS) return `תוקף עד ${MAX_CARD_DAYS} ימים (שנתיים)`;
  return null;
}

function monthsLabel(months: number): string {
  if (months === 1) return "חודש";
  if (months === 2) return "חודשיים";
  if (months === 6) return "חצי שנה";
  return `${months} חודשים`;
}

function weeksLabel(weeks: number): string {
  if (weeks === 1) return "שבוע";
  if (weeks === 2) return "שבועיים";
  return `${weeks} שבועות`;
}

function daysLabel(days: number): string {
  if (days === 1) return "יום אחד";
  if (days === 2) return "יומיים";
  if (days === 365) return "שנה";
  return `${days} ימים`;
}

/** A length in words, such as "חצי שנה", "14 שבועות" or "45 ימים". */
export function validityLabel(days: number): string {
  const { amount, unit } = validityParts(days);
  if (unit === "months") return monthsLabel(amount);
  if (unit === "weeks") return weeksLabel(amount);
  return daysLabel(amount);
}

/** The line every screen shows under a price: "בתוקף חצי שנה". */
export function validFor(days: number): string {
  return `בתוקף ${validityLabel(days)}`;
}

/** A time plan's period beside its price: "לחודש", "לחצי שנה", "ל-4 חודשים". */
export function forValidity(days: number): string {
  const label = validityLabel(days);
  return /^\d/.test(label) ? `ל-${label}` : `ל${label}`;
}

/** What an admin typed, as days, or why it cannot be saved. */
export function readValidity(amountText: string, unit: ValidityUnit): { days: number | null; problem: string | null } {
  const validity = { amount: amountText.trim() === "" ? Number.NaN : Number(amountText), unit };
  const problem = validityProblem(validity);
  return { days: problem ? null : validityDays(validity), problem };
}
