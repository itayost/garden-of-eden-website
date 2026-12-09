import { groupBy } from "@/lib/utils/collections";
import { daysBetween } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";

/**
 * Players who stopped coming (שחקנים שלא מגיעים): a Trainee who trained in the
 * last RECENT_WINDOW_DAYS and not in the last ABSENT_AFTER_DAYS. Staff are
 * told until someone documents a call with them after their last training;
 * training again or booking a Slot ahead takes them off at once. Nothing is
 * sent to the player: the alert is for staff only. Pure.
 */

/** Days since the last training at which a player is listed (owner, 2026-12-09: two weeks). */
export const ABSENT_AFTER_DAYS = 14;

/** The "לא מגיעים" tab's search parameter, its own so the other retention tabs stay unfiltered. */
export const ABSENT_SEARCH_PARAM = "absentQ";

/** One live Trainee who trained in the window read, as the loader found them. */
export interface TraineeRecent {
  readonly profileId: string;
  readonly name: string;
  /** Own phone, E.164; null when none or not an Israeli mobile. */
  readonly phone: string | null;
  /** The parent's phone, E.164: a call logged under it counts too. */
  readonly guardianPhone: string | null;
  readonly branchIds: readonly string[];
  readonly lastTrainedOn: string;
  /** On the Roster of a Slot still to come. */
  readonly bookedAhead: boolean;
  /** A Freeze holds today. */
  readonly frozen: boolean;
  /** Linked to Arbox, so their Arbox entrances count as trainings. */
  readonly arboxLinked: boolean;
  /** profiles.is_active: only an active trainee is listed; every one gets a last training. */
  readonly active: boolean;
}

/** A documented retention call: its phone (E.164) and when it was logged. */
export interface LoggedCall {
  readonly trainee_phone: string;
  readonly created_at: string;
}

export interface AbsentPlayer {
  readonly profileId: string;
  readonly name: string;
  readonly phone: string | null;
  readonly branchIds: readonly string[];
  readonly lastTrainedOn: string;
  /** Whole days from the last training to today. */
  readonly daysAway: number;
  /** The Israel day of the latest call documented after the last training; null while nobody called. */
  readonly calledOn: string | null;
}

/** Whether a Trainee is away long enough to be listed, before calls are looked at. */
export function isAway(trainee: TraineeRecent, today: string, arboxFailed: boolean): boolean {
  if (!trainee.active || trainee.frozen || trainee.bookedAhead) return false;
  // Without Arbox, an Arbox member may have trained there: never accuse them on the calendar alone.
  if (arboxFailed && trainee.arboxLinked) return false;
  return daysBetween(trainee.lastTrainedOn, today) >= ABSENT_AFTER_DAYS;
}

/**
 * Every player away for ABSENT_AFTER_DAYS or more, those nobody called first,
 * then the longest away first. A call counts when it was logged under the
 * player's or the parent's phone on a day after the last training.
 */
export function absentPlayers(
  trainees: readonly TraineeRecent[],
  calls: readonly LoggedCall[],
  today: string,
  arboxFailed: boolean,
): AbsentPlayer[] {
  const callsByPhone = groupBy(calls, (call) => call.trainee_phone);
  const lastCallAfter = (phones: readonly (string | null)[], day: string): string | null => {
    const after = phones
      .flatMap((phone) => (phone === null ? [] : (callsByPhone.get(phone) ?? [])))
      .map((call) => israelDateStr(call.created_at))
      .filter((d) => d > day);
    return after.length === 0 ? null : after.reduce((a, b) => (b > a ? b : a));
  };
  return trainees
    .filter((t) => isAway(t, today, arboxFailed))
    .map((t) => ({
      profileId: t.profileId,
      name: t.name,
      phone: t.phone,
      branchIds: t.branchIds,
      lastTrainedOn: t.lastTrainedOn,
      daysAway: daysBetween(t.lastTrainedOn, today),
      calledOn: lastCallAfter([t.phone, t.guardianPhone], t.lastTrainedOn),
    }))
    .sort(
      (a, b) =>
        Number(a.calledOn !== null) - Number(b.calledOn !== null) ||
        a.lastTrainedOn.localeCompare(b.lastTrainedOn) ||
        a.name.localeCompare(b.name, "he"),
    );
}

/** Whether a row belongs to the given branches; null means every branch. */
export const inBranches = (row: { readonly branchIds: readonly string[] }, branchIds: readonly string[] | null) =>
  branchIds === null || row.branchIds.some((id) => branchIds.includes(id));
