import { addDays } from "@/lib/utils/iso-date";
import type { Checkin } from "./checkin";

const WEEK_DAYS = 7;

export interface CheckinWeek {
  /** The last seven days, oldest first; a day not answered has no Check-in. */
  days: { date: string; checkin: Checkin | null }[];
  /** Averages over the answered days, to one decimal; null when none was answered. */
  sleep: number | null;
  energy: number | null;
  /** Days sore muscles were reported, newest first. */
  soreOn: string[];
}

const average = (values: readonly number[]): number | null =>
  values.length === 0 ? null : Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10;

/** The week up to today, for staff to read at a glance. */
export function checkinWeek(checkins: readonly Checkin[], today: string): CheckinWeek {
  const byDate = new Map(checkins.map((c) => [c.date, c]));
  const days = Array.from({ length: WEEK_DAYS }, (_, i) => {
    const date = addDays(today, i - (WEEK_DAYS - 1));
    return { date, checkin: byDate.get(date) ?? null };
  });
  const answered = days.flatMap((day) => (day.checkin ? [day.checkin] : []));
  return {
    days,
    sleep: average(answered.map((c) => c.sleepHours)),
    energy: average(answered.map((c) => c.energy)),
    soreOn: answered.filter((c) => c.soreness).map((c) => c.date).reverse(),
  };
}
