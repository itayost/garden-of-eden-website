import { rosterLabel } from "@/lib/utils/roster-label";
import type { WeekDay } from "@/lib/utils/schedule-week";
import type { ScheduleSlot } from "@/types/schedule";
import type { OnDuty, OnDutyBand } from "@/types/weekly-schedule";

/** What one day holds at one hour. */
export interface HourCell {
  date: string;
  slots: ScheduleSlot[];
  /** On a day not built yet, what the standing week puts there. */
  bands: OnDutyBand[];
}

export interface HourRow {
  /** HH:MM. */
  time: string;
  /** One per day, in the days' order. */
  cells: HourCell[];
}

const hourOf = (slot: Pick<ScheduleSlot, "start_time">) => slot.start_time.slice(0, 5);

/** A day nobody built shows its standing week; a built day shows only its board. */
const previewBands = (day: WeekDay) => (day.isBuilt ? [] : day.onDuty.bands);

/** The week as rows of hours: every hour that holds something on any of the days. */
export function hourRows(days: readonly WeekDay[]): HourRow[] {
  const times = new Set(
    days.flatMap((day) => [...day.slots.map(hourOf), ...previewBands(day).map((band) => band.startTime)]),
  );
  return [...times].sort().map((time) => ({
    time,
    cells: days.map((day) => ({
      date: day.date,
      slots: day.slots.filter((slot) => hourOf(slot) === time),
      bands: previewBands(day).filter((band) => band.startTime === time),
    })),
  }));
}

export interface DutyPerson {
  id: string | null;
  name: string;
}

/** Everyone the day's stretches name, once each, by the hour they start. */
export function dutyPeople(onDuty: Pick<OnDuty, "bands">): DutyPerson[] {
  const byKey = new Map<string, DutyPerson>();
  for (const { id, name } of onDuty.bands.flatMap((band) => band.trainers)) {
    const key = id ?? name;
    if (!byKey.has(key)) byKey.set(key, { id, name });
  }
  return [...byKey.values()];
}

/** "16:00 עד 21:30" across the day's stretches; "16:00 והלאה" when one has no end; null with none. */
export function dutyHours(onDuty: Pick<OnDuty, "bands">): string | null {
  if (onDuty.bands.length === 0) return null;
  const from = onDuty.bands.map((band) => band.startTime).sort()[0];
  const ends = onDuty.bands.map((band) => band.endTime);
  if (ends.includes(null)) return `${from} והלאה`;
  return `${from} עד ${ends.sort().at(-1)}`;
}

/** The hour is unstaffed by absence only when nobody on it is left. */
export function isUnstaffedByAbsence(
  slot: Pick<ScheduleSlot, "trainers">,
  onDuty: Pick<OnDuty, "absences">,
): boolean {
  const absent = new Set(onDuty.absences.map((absence) => absence.trainerId));
  return slot.trainers.length > 0 && slot.trainers.every((t) => t.trainer_id !== null && absent.has(t.trainer_id));
}

export interface SlotSeats {
  label: string;
  state: "open" | "full" | "over";
}

/** How full a Slot is; cancelled roster rows hold no seat. */
export function slotSeats({ trainees, max_trainees }: Pick<ScheduleSlot, "trainees" | "max_trainees">): SlotSeats {
  const taken = trainees.filter((t) => t.cancelled_at === null).length;
  if (max_trainees === null) return { label: taken === 0 ? "אין רשומים" : rosterLabel(taken), state: "open" };
  if (taken === max_trainees && taken > 0) return { label: `מלא · ${taken}/${max_trainees}`, state: "full" };
  if (taken > max_trainees) return { label: `${taken}/${max_trainees} מקומות`, state: "over" };
  return { label: taken === 0 ? "אין רשומים" : `${taken}/${max_trainees} מקומות`, state: "open" };
}
