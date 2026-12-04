/**
 * Checks on what the level card and the nightly job are given. Pure.
 *
 * The card's numbers come from the ledger and the stored status, which the
 * database already bounds; these checks are the last line, so a broken row
 * can never show a negative level, a NaN or an empty week target.
 */
import type { IsraelNow } from "@/lib/schedule/booking-rules";
import type { LevelCardInput } from "./level-card";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const MINUTES_IN_DAY = 24 * 60;

/** A real calendar day written as YYYY-MM-DD. */
export function isIsoDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isIsraelNow(now: IsraelNow): boolean {
  return isIsoDay(now.date) && Number.isInteger(now.minutes) && now.minutes >= 0 && now.minutes < MINUTES_IN_DAY;
}

/** A whole count, 0 or more; anything else is 0. */
const count = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);

export function cleanCardInput(input: LevelCardInput): LevelCardInput {
  return {
    totalPoints: count(input.totalPoints),
    streakWeeks: count(input.streakWeeks),
    weekTrained: count(input.weekTrained),
    weekTarget: Math.max(1, count(input.weekTarget)),
  };
}
