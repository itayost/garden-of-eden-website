/**
 * Who trained when: the shapes every attendance reader shares. The loaders
 * that fill them are server-only (`roster.ts`, `arbox.ts`, `freezes.ts`); the
 * types are plain so pure rules and client code can take them too.
 */

/** One linked Roster row of a Trainee, on a Slot's date and time. */
export interface RosterAttendance {
  date: string;
  startTime: string;
  focus: string | null;
  slotId: string;
  /** rowCounts() of the row, worked out by the loader; a recorded removal never counts. */
  counts: boolean;
  lateCancel: boolean;
  /**
   * Booked (not cancelled or removed) on a Slot staff Called off: charged
   * nobody, attended by nobody. The loader always sets it; absent reads false.
   */
  calledOff?: boolean;
  /** The Slot's trainers by their first word, in the Slot's order. */
  trainerFirstNames: string[];
}

/** One Arbox entrance of a profile, on its Israel day. */
export interface ArboxEntrance {
  date: string;
  className: string | null;
}

/**
 * A Freeze's days: it starts on `startsOn` and ends at the earlier of its end
 * and an early end; `endedOn` is the Israel day of `ended_at` when it was
 * ended early.
 */
export interface FreezeSpan {
  startsOn: string;
  endsOn: string | null;
  endedOn: string | null;
}
