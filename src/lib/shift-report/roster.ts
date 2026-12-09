/**
 * The trainees a trainer had on the calendar on one day, for step 1 of the
 * Shift report. Pure.
 *
 * Only Slots the trainer is on and that were not Called off, and only Roster
 * rows linked to an account that were neither cancelled (late or not: the
 * child did not come) nor removed.
 */

/** The `daily_schedule_slots` select that yields `RosterSlot` rows. */
export const ROSTER_SLOT_SELECT =
  "start_time, called_off_at, trainers:daily_schedule_slot_trainers(trainer_id), trainees:daily_schedule_slot_trainees(trainee_id, trainee_name, order_index, cancelled_at, removed_at)";

export interface RosterSlot {
  start_time: string;
  called_off_at: string | null;
  trainers: ReadonlyArray<{ trainer_id: string | null }>;
  trainees: ReadonlyArray<{
    trainee_id: string | null;
    trainee_name: string;
    order_index: number;
    cancelled_at: string | null;
    removed_at?: string | null;
  }>;
}

export interface TrainerRoster {
  /** "17:00", earliest first. */
  times: string[];
  trainees: Array<{ id: string; full_name: string }>;
}

export function trainerRoster(slots: readonly RosterSlot[], trainerId: string): TrainerRoster {
  const mine = slots
    .filter((slot) => slot.called_off_at === null && slot.trainers.some((t) => t.trainer_id === trainerId))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const rows = mine.flatMap((slot) =>
    [...slot.trainees]
      .sort((a, b) => a.order_index - b.order_index)
      .filter((r) => r.trainee_id !== null && r.cancelled_at === null && !r.removed_at),
  );
  const trainees = rows
    .filter((r, i) => rows.findIndex((other) => other.trainee_id === r.trainee_id) === i)
    .map((r) => ({ id: r.trainee_id as string, full_name: r.trainee_name }));

  const times = mine.map((slot) => slot.start_time.slice(0, 5));
  return { times: times.filter((t, i) => times.indexOf(t) === i), trainees };
}
