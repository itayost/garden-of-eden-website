import { addDays, daysBetween, shortDate } from "@/lib/utils/iso-date";
import { hebrewWeekday } from "@/lib/utils/date";
import { cleanGuestName, guestNameKey } from "@/lib/schedule/training-history";
import type { StaffTask } from "../types";
import { traineeHref, type SignalEntry } from "./branch-signals";

/**
 * Work read off the calendar: who trains without an Assessment, names typed
 * with no account, Slots with no trainer, and sessions not built yet. Pure;
 * the loader reads the Slots and their Rosters once and every rule here
 * shares them.
 */

/** Trained in this many days, counting today: "מתאמן". */
export const TRAINING_WINDOW_DAYS = 30;
/** Names typed with no account are asked about for this many days. */
export const UNLINKED_WINDOW_DAYS = 14;
/** Slots with no trainer are looked for this many days ahead, counting today. */
export const STAFFING_AHEAD_DAYS = 7;
/** A Trainee is new, for the first-Assessment task, this long after the account opened. */
export const NEW_TRAINEE_DAYS = 60;
/** A coach is asked for a first Assessment of a Trainee they coached this lately. */
export const COACHED_WINDOW_DAYS = 14;
/** A branch builds sessions when it built at least one in this many days. */
export const BUILDS_WINDOW_DAYS = 14;

export interface SlotRow {
  readonly id: string;
  readonly branch_id: string | null;
  readonly schedule_date: string;
  readonly start_time: string;
  readonly called_off_at: string | null;
  /** Trainers with an account; a trainer typed by name only is not here. */
  readonly trainerIds: readonly string[];
  /** Every trainer on the Slot, named or linked. */
  readonly trainerCount: number;
}

export interface RosterRow {
  readonly id: string;
  readonly slot_id: string;
  readonly trainee_id: string | null;
  readonly trainee_name: string;
  readonly cancelled_at: string | null;
  readonly removed_at: string | null;
}

/** On the roster and still coming (or came): not cancelled, not removed. */
const isActive = (row: RosterRow) => row.cancelled_at === null && row.removed_at === null;

const hhmm = (time: string) => time.slice(0, 5);
const slotLabel = (slot: SlotRow) => `${hebrewWeekday(slot.schedule_date)} ${shortDate(slot.schedule_date)}, ${hhmm(slot.start_time)}`;
const calendarHref = (slot: SlotRow) =>
  `/admin/calendar?date=${slot.schedule_date}${slot.branch_id ? `&branch=${slot.branch_id}` : ""}`;

export interface TrainedTrainee {
  readonly traineeId: string;
  readonly name: string;
  readonly branchIds: readonly string[];
  readonly firstDate: string;
  readonly lastDate: string;
  /** Trainers of the Slots they trained in, with the last day each coached them. */
  readonly coachedBy: ReadonlyMap<string, string>;
}

/**
 * Trainees who came to a Slot in the window, up to now (a Slot today that has
 * not started does not count yet); a Called off Slot does not count. nowTime
 * is Israel "HH:MM".
 */
export function trainedTrainees(
  slots: readonly SlotRow[],
  roster: readonly RosterRow[],
  today: string,
  nowTime: string,
  days: number = TRAINING_WINDOW_DAYS,
): TrainedTrainee[] {
  const from = addDays(today, -(days - 1));
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const byTrainee = new Map<
    string,
    { name: string; branches: Set<string>; first: string; last: string; coached: Map<string, string> }
  >();
  for (const row of roster) {
    if (row.trainee_id === null || !isActive(row)) continue;
    const slot = slotById.get(row.slot_id);
    if (!slot || slot.called_off_at !== null) continue;
    if (slot.schedule_date < from || slot.schedule_date > today) continue;
    if (slot.schedule_date === today && hhmm(slot.start_time) > nowTime) continue;
    const entry = byTrainee.get(row.trainee_id) ?? {
      name: row.trainee_name,
      branches: new Set<string>(),
      first: slot.schedule_date,
      last: slot.schedule_date,
      coached: new Map<string, string>(),
    };
    if (slot.branch_id) entry.branches.add(slot.branch_id);
    if (slot.schedule_date < entry.first) entry.first = slot.schedule_date;
    if (slot.schedule_date > entry.last) entry.last = slot.schedule_date;
    for (const trainerId of slot.trainerIds) {
      const prev = entry.coached.get(trainerId);
      if (prev === undefined || slot.schedule_date > prev) entry.coached.set(trainerId, slot.schedule_date);
    }
    byTrainee.set(row.trainee_id, entry);
  }
  return [...byTrainee.entries()].map(([traineeId, e]) => ({
    traineeId,
    name: e.name,
    branchIds: [...e.branches].sort(),
    firstDate: e.first,
    lastDate: e.last,
    coachedBy: e.coached,
  }));
}

/** Per branch: trainees who trained there in the window and have no live Assessment at all. */
export function neverAssessedEntries(
  trained: readonly TrainedTrainee[],
  assessed: ReadonlySet<string>,
): Map<string, SignalEntry[]> {
  const byBranch = new Map<string, SignalEntry[]>();
  for (const t of trained) {
    if (assessed.has(t.traineeId)) continue;
    for (const branchId of t.branchIds) {
      const entry: SignalEntry = {
        id: t.traineeId,
        label: t.name,
        detail: `מתאמן מ-${shortDate(t.firstDate)}`,
        href: `/admin/assessments/${t.traineeId}`,
        date: t.firstDate,
      };
      byBranch.set(branchId, [...(byBranch.get(branchId) ?? []), entry]);
    }
  }
  return byBranch;
}

/** Per branch: trainees who trained there in the window and have no birthdate on their profile. */
export function missingBirthdateEntries(
  trained: readonly TrainedTrainee[],
  withBirthdate: ReadonlySet<string>,
): Map<string, SignalEntry[]> {
  const byBranch = new Map<string, SignalEntry[]>();
  for (const t of trained) {
    if (withBirthdate.has(t.traineeId)) continue;
    for (const branchId of t.branchIds) {
      const entry: SignalEntry = {
        id: t.traineeId,
        label: t.name,
        detail: null,
        href: traineeHref(t.traineeId),
        date: t.firstDate,
      };
      byBranch.set(branchId, [...(byBranch.get(branchId) ?? []), entry]);
    }
  }
  return byBranch;
}

/**
 * A coach's own share: new Trainees (account opened lately) with no
 * Assessment whom they coached lately. Every coach of the Trainee sees it;
 * the first Assessment closes it for all of them.
 */
export function firstAssessmentTask(
  trained: readonly TrainedTrainee[],
  assessed: ReadonlySet<string>,
  accountOpened: ReadonlyMap<string, string>,
  trainerId: string,
  today: string,
): StaffTask[] {
  const newFrom = addDays(today, -NEW_TRAINEE_DAYS);
  const coachedFrom = addDays(today, -(COACHED_WINDOW_DAYS - 1));
  const due = trained
    .filter((t) => !assessed.has(t.traineeId))
    .filter((t) => (accountOpened.get(t.traineeId) ?? "") >= newFrom)
    .filter((t) => (t.coachedBy.get(trainerId) ?? "") >= coachedFrom)
    .sort((a, b) => a.firstDate.localeCompare(b.firstDate) || a.name.localeCompare(b.name, "he"));
  if (due.length === 0) return [];
  const href = (t: TrainedTrainee) => `/admin/assessments/${t.traineeId}`;
  return [
    {
      id: "mine:first_assessment",
      source: "first_assessment",
      section: "mine",
      tone: "soon",
      dueLabel: null,
      icon: "ruler",
      title: due.length === 1 ? `מבדק ראשון ל${due[0].name}` : `מבדק ראשון ל-${due.length} שחקנים חדשים`,
      detail: "התחילו להתאמן אצלך ואין להם מבדק. בלי מבדק אין יעדים ואין השוואה לבני הגיל.",
      href: due.length === 1 ? href(due[0]) : "/admin/assessments",
      actionLabel: "למבדק",
      items:
        due.length === 1
          ? []
          : due.map((t) => ({
              id: t.traineeId,
              label: t.name,
              detail: `מתאמן מ-${shortDate(t.firstDate)}`,
              href: href(t),
              actionLabel: "למבדק",
            })),
      rank: -daysBetween(due[0].firstDate, today),
    },
  ];
}

/** Per branch: names typed into a Roster with no account, in the last two weeks, one entry per name. */
export function unlinkedNameEntries(
  slots: readonly SlotRow[],
  roster: readonly RosterRow[],
  today: string,
  days: number = UNLINKED_WINDOW_DAYS,
): Map<string, SignalEntry[]> {
  const from = addDays(today, -(days - 1));
  const slotById = new Map(slots.map((s) => [s.id, s]));
  const byKey = new Map<string, { branchId: string; slot: SlotRow; name: string; count: number }>();
  for (const row of roster) {
    if (row.trainee_id !== null || !isActive(row)) continue;
    const slot = slotById.get(row.slot_id);
    if (!slot || !slot.branch_id || slot.called_off_at !== null) continue;
    if (slot.schedule_date < from || slot.schedule_date > today) continue;
    // The same spelling rule as the users list's "ביומן ללא משתמש".
    const name = cleanGuestName(row.trainee_name);
    if (name === "") continue;
    const key = `${slot.branch_id}|${guestNameKey(name)}`;
    const prev = byKey.get(key);
    // The latest Slot is where it is easiest to link from.
    const latest = prev && prev.slot.schedule_date >= slot.schedule_date ? prev.slot : slot;
    byKey.set(key, { branchId: slot.branch_id, slot: latest, name, count: (prev?.count ?? 0) + 1 });
  }
  const byBranch = new Map<string, SignalEntry[]>();
  for (const [key, v] of byKey) {
    const entry: SignalEntry = {
      id: key,
      label: v.name,
      detail: v.count === 1 ? slotLabel(v.slot) : `${v.count} פעמים, האחרון ${slotLabel(v.slot)}`,
      href: calendarHref(v.slot),
      date: v.slot.schedule_date,
    };
    byBranch.set(v.branchId, [...(byBranch.get(v.branchId) ?? []), entry]);
  }
  return byBranch;
}

/** Per branch: Slots in the coming week, not started yet, with nobody to run them. nowTime is Israel "HH:MM". */
export function unstaffedSlotEntries(
  slots: readonly SlotRow[],
  today: string,
  nowTime: string,
  days: number = STAFFING_AHEAD_DAYS,
): Map<string, SignalEntry[]> {
  const until = addDays(today, days - 1);
  const byBranch = new Map<string, SignalEntry[]>();
  for (const slot of slots) {
    if (!slot.branch_id || slot.called_off_at !== null || slot.trainerCount > 0) continue;
    if (slot.schedule_date < today || slot.schedule_date > until) continue;
    if (slot.schedule_date === today && hhmm(slot.start_time) <= nowTime) continue;
    const entry: SignalEntry = {
      id: slot.id,
      label: slotLabel(slot),
      detail: null,
      href: calendarHref(slot),
      date: slot.schedule_date,
    };
    byBranch.set(slot.branch_id, [...(byBranch.get(slot.branch_id) ?? []), entry]);
  }
  return byBranch;
}

export interface SessionRow {
  readonly slot_id: string | null;
  readonly trainee_id: string;
}

/**
 * The coach's Slots from now to the end of tomorrow whose linked Trainees have
 * no session built yet. Only in branches that build sessions (one built
 * lately), so a branch that does not work this way is never nagged. nowTime
 * is Israel "HH:MM".
 */
export function unbuiltSessionsTask(
  slots: readonly SlotRow[],
  roster: readonly RosterRow[],
  sessions: readonly SessionRow[],
  buildingBranches: ReadonlySet<string>,
  trainerId: string,
  today: string,
  nowTime: string,
): StaffTask[] {
  const tomorrow = addDays(today, 1);
  const built = new Set(sessions.map((s) => `${s.slot_id}|${s.trainee_id}`));
  const mine = slots
    .filter((s) => s.trainerIds.includes(trainerId) && s.called_off_at === null)
    .filter((s) => s.branch_id !== null && buildingBranches.has(s.branch_id))
    .filter((s) => (s.schedule_date === today && hhmm(s.start_time) > nowTime) || s.schedule_date === tomorrow)
    .sort((a, b) => a.schedule_date.localeCompare(b.schedule_date) || a.start_time.localeCompare(b.start_time));
  const open = mine
    .map((slot) => ({
      slot,
      missing: roster.filter(
        (r) => r.slot_id === slot.id && r.trainee_id !== null && isActive(r) && !built.has(`${slot.id}|${r.trainee_id}`),
      ).length,
    }))
    .filter((x) => x.missing > 0);
  if (open.length === 0) return [];
  const total = open.reduce((n, x) => n + x.missing, 0);
  const first = open[0].slot;
  const when = (slot: SlotRow) => `${slot.schedule_date === today ? "היום" : "מחר"} ${hhmm(slot.start_time)}`;
  const href = (slot: SlotRow) =>
    `/admin/schedule?date=${slot.schedule_date}${slot.branch_id ? `&branch=${slot.branch_id}` : ""}&mine=1&pending=1`;
  return [
    {
      id: "mine:unbuilt_sessions",
      source: "unbuilt_sessions",
      section: "mine",
      tone: first.schedule_date === today ? "today" : "soon",
      dueLabel: `לפני ${when(first)}`,
      icon: "dumbbell",
      title:
        open.length === 1
          ? `לבנות אימון ל-${total === 1 ? "שחקן אחד" : `${total} שחקנים`} באימון ${when(first)}`
          : `לבנות אימון ל-${total} שחקנים ב-${open.length} אימונים`,
      detail: "שחקנים ברשימה שעוד אין להם אימון בנוי.",
      href: href(first),
      actionLabel: "לבניית אימונים",
      items:
        open.length === 1
          ? []
          : open.map(({ slot, missing }) => ({
              id: slot.id,
              label: `אימון ${when(slot)}`,
              detail: missing === 1 ? "שחקן אחד בלי אימון" : `${missing} שחקנים בלי אימון`,
              href: href(slot),
              actionLabel: "בנה",
            })),
      rank: 0,
    },
  ];
}
