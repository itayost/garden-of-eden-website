import { addDays, daysBetween } from "@/lib/utils/iso-date";
import { startOfWeek, weekDates } from "@/lib/utils/schedule-week";
import { weekdayOf } from "@/lib/utils/weekly-schedule";
import { blockLetter } from "./blocks";
import { addBlocks, allRows, newBlock, withFreshKeys, type BuilderBlock } from "./builder-blocks";

/**
 * A program of several weeks as the coach's screen holds it (online programs,
 * stage 3): the program's frame, and the workout of each day by its date.
 * Every act returns a new draft; a day nobody touched stays the same object,
 * which is how a save knows what changed. A program template is the same
 * draft on made-up dates from TEMPLATE_START, its first workout on Sunday,
 * the second on Monday and so on. Pure.
 */

export const MAX_PROGRAM_WEEKS = 16;
export const MAX_PROGRAM_NAME = 100;
export const MAX_PROGRAM_GOAL = 200;
export const MAX_WEEK_NOTE = 300;

/** A Sunday, long before any real workout. */
export const TEMPLATE_START = "2000-01-02";

/** What an empty training day opens with. */
export const PROGRAM_STARTS = ["sections", "blank"] as const;
export type ProgramStart = (typeof PROGRAM_STARTS)[number];

/** The ready parts of a workout, each a named block waiting for exercises. */
export const READY_SECTIONS = ["חימום", "מהירות", "כוח מתפרץ", "כוח", "סבולת", "שחרור"] as const;

export interface ProgramFrame {
  /** Null until the program is stored. */
  id: string | null;
  name: string;
  goal: string;
  /** The first day of training; week 1 is the Sunday to Saturday around it. */
  startsOn: string;
  weeks: number;
  /** Weekdays, 0 is Sunday. */
  trainingDays: number[];
  /** One text a week, for the staff; a missing one is empty. */
  weekNotes: string[];
  startsFrom: ProgramStart;
}

export interface DraftDay {
  blocks: BuilderBlock[];
  /** The day type the coach chose; null = as the next game says. */
  label: string | null;
}

export interface ProgramDraft {
  /** Null for a week that is in no program. */
  frame: ProgramFrame | null;
  /** The Sunday of the first week shown. */
  firstDay: string;
  /** By date; may also hold the week before the first, to copy from. */
  days: Readonly<Record<string, DraftDay>>;
}

export const weeksIn = (draft: ProgramDraft) => draft.frame?.weeks ?? 1;

/** The last day of a program: the Saturday of its last week. */
export const programEnd = (frame: Pick<ProgramFrame, "startsOn" | "weeks">) =>
  addDays(startOfWeek(frame.startsOn), frame.weeks * 7 - 1);

/** Which of a program's weeks holds a day, from 0; null outside it. */
export function weekIndexOf(frame: Pick<ProgramFrame, "startsOn" | "weeks">, date: string): number | null {
  const index = Math.floor(daysBetween(startOfWeek(frame.startsOn), date) / 7);
  return index >= 0 && index < frame.weeks ? index : null;
}

export const weekOf = (draft: ProgramDraft, week: number) => weekDates(addDays(draft.firstDay, week * 7));

export const hasRows = (day: DraftDay | undefined) => day !== undefined && day.blocks.some((block) => block.rows.length > 0);

/** One of the program's training days, from its first day on. */
export const isTrainingDay = (frame: ProgramFrame | null, date: string) =>
  frame !== null && date >= frame.startsOn && frame.trainingDays.includes(weekdayOf(date));

const startingBlocks = (frame: ProgramFrame | null, date: string): BuilderBlock[] =>
  frame?.startsFrom === "sections"
    ? READY_SECTIONS.map((name, index) => ({ ...newBlock(`start-${date}-${index}`), name }))
    : [newBlock(`start-${date}-0`)];

/** A day as the screen shows it; one nobody built opens with what the program starts from. */
export const dayOf = (draft: ProgramDraft, date: string): DraftDay =>
  draft.days[date] ?? { blocks: startingBlocks(draft.frame, date), label: null };

export const setDay = (draft: ProgramDraft, date: string, patch: Partial<DraftDay>): ProgramDraft => ({
  ...draft,
  days: { ...draft.days, [date]: { ...dayOf(draft, date), ...patch } },
});

/** The day as nobody touched it: its workout is gone. */
export function clearDay(draft: ProgramDraft, date: string): ProgramDraft {
  return { ...draft, days: Object.fromEntries(Object.entries(draft.days).filter(([key]) => key !== date)) };
}

/** The week's days to list: with a workout, or one of the training days. */
export const listedDays = (draft: ProgramDraft, week: number) =>
  weekOf(draft, week).filter((date) => hasRows(draft.days[date]) || isTrainingDay(draft.frame, date));

/** The blocks that hold something, which is all a copy takes. */
const filled = (blocks: readonly BuilderBlock[]) => blocks.filter((block) => block.rows.length > 0);

/** A copied day into another one: into an empty day in its place, else after what is there. */
export function pasteDay(
  draft: ProgramDraft,
  copied: readonly BuilderBlock[],
  date: string,
  keyFor: (of: string) => string,
): { draft: ProgramDraft; dropped: number } {
  const fresh = withFreshKeys(filled(copied), keyFor);
  const target = draft.days[date];
  if (!hasRows(target)) return { draft: setDay(draft, date, { blocks: fresh }), dropped: 0 };
  const { blocks, dropped } = addBlocks(target.blocks, fresh);
  return { draft: setDay(draft, date, { blocks }), dropped };
}

export interface WeekCopy {
  draft: ProgramDraft;
  /** Days copied, and days left alone because they already had a workout. */
  copied: number;
  kept: number;
}

/** One week's workouts onto the same weekdays of another; a built day is never replaced. */
export function copyWeek(draft: ProgramDraft, from: number, to: number, keyFor: (of: string) => string): WeekCopy {
  const target = weekOf(draft, to);
  return weekOf(draft, from).reduce<WeekCopy>(
    (sofar, date, weekday) => {
      const source = draft.days[date];
      if (!hasRows(source)) return sofar;
      if (hasRows(draft.days[target[weekday]])) return { ...sofar, kept: sofar.kept + 1 };
      const blocks = withFreshKeys(filled(source.blocks), keyFor);
      // The day type belongs to the date and its game, so it is not copied.
      return { ...sofar, draft: setDay(sofar.draft, target[weekday], { blocks }), copied: sofar.copied + 1 };
    },
    { draft, copied: 0, kept: 0 },
  );
}

/** One more week at the end; the longest program stays as it is. */
export const addWeek = (draft: ProgramDraft): ProgramDraft =>
  draft.frame && draft.frame.weeks < MAX_PROGRAM_WEEKS
    ? { ...draft, frame: { ...draft.frame, weeks: draft.frame.weeks + 1 } }
    : draft;

/** "Duplicate the week": into the next one, which is added when this is the last. */
export function duplicateWeek(draft: ProgramDraft, week: number, keyFor: (of: string) => string): WeekCopy {
  const wide = week + 1 < weeksIn(draft) ? draft : addWeek(draft);
  return week + 1 < weeksIn(wide) ? copyWeek(wide, week, week + 1, keyFor) : { draft, copied: 0, kept: 0 };
}

export const setWeekNote = (frame: ProgramFrame, week: number, note: string): ProgramFrame => ({
  ...frame,
  weekNotes: Array.from({ length: Math.max(frame.weekNotes.length, week + 1) }, (_, i) =>
    i === week ? note : (frame.weekNotes[i] ?? ""),
  ),
});

/** The last week that holds a workout, from 0; -1 with none. A program may not get shorter than that. */
export function lastBuiltWeek(draft: ProgramDraft): number {
  const weeks = Array.from({ length: weeksIn(draft) }, (_, week) => week);
  return weeks.findLast((week) => weekOf(draft, week).some((date) => hasRows(draft.days[date]))) ?? -1;
}

export interface DraftChanges {
  frame: boolean;
  /** Days to save, and stored days whose workout is gone. */
  days: string[];
  removed: string[];
}

/** What a save has to write: `saved` is the draft as last stored, `stored` the dates that hold a session. */
export function draftChanges(draft: ProgramDraft, saved: ProgramDraft, stored: ReadonlySet<string>): DraftChanges {
  const dates = [...new Set([...Object.keys(draft.days), ...stored])].sort();
  const touched = dates.filter((date) => draft.days[date] !== saved.days[date]);
  return {
    frame: draft.frame !== saved.frame,
    days: touched.filter((date) => hasRows(draft.days[date])),
    removed: touched.filter((date) => stored.has(date) && !hasRows(draft.days[date])),
  };
}

export const isChanged = (changes: DraftChanges) => changes.frame || changes.days.length > 0 || changes.removed.length > 0;

/** "A חימום · B מהירות · 9 תרגילים", a day closed. */
export function daySummary(blocks: readonly BuilderBlock[]): string {
  const full = filled(blocks);
  const count = allRows(full).length;
  const exercises = count === 1 ? "תרגיל אחד" : `${count} תרגילים`;
  const named = full.length > 1 || full[0]?.name.trim();
  // The letter is the block's place in the workout as it will be saved, with no empty ones.
  return [...(named ? full.map((block, index) => [blockLetter(index), block.name.trim()].filter(Boolean).join(" ")) : []), exercises].join(" · ");
}

/** Whether a template has something to save. It has no stored dates of its own: what was saved is what `saved` holds. */
export const isTemplateChanged = (draft: ProgramDraft, saved: ProgramDraft): boolean =>
  isChanged(draftChanges(draft, saved, new Set(Object.keys(saved.days).filter((date) => hasRows(saved.days[date])))));

/** A workout of a program template: which week, and which workout of the week. */
export interface TemplatePlace {
  week: number;
  index: number;
}

/** A draft's workouts as a template keeps them: by week and by their order in it. */
export function templatePlaces(draft: ProgramDraft): (TemplatePlace & { blocks: BuilderBlock[] })[] {
  return Array.from({ length: weeksIn(draft) }, (_, week) =>
    weekOf(draft, week)
      .filter((date) => hasRows(draft.days[date]))
      .map((date, index) => ({ week, index, blocks: draft.days[date].blocks })),
  ).flat();
}

/** The same for a template's own draft, where a workout keeps its number even when one before it is empty. */
export const placesAsNumbered = (draft: ProgramDraft): (TemplatePlace & { blocks: BuilderBlock[] })[] =>
  Array.from({ length: weeksIn(draft) }, (_, week) =>
    weekOf(draft, week).flatMap((date, index) =>
      hasRows(draft.days[date]) ? [{ week, index, blocks: draft.days[date].blocks }] : [],
    ),
  ).flat();

/** The made-up date of a template's workout. */
export const templateDate = ({ week, index }: TemplatePlace) => addDays(TEMPLATE_START, week * 7 + index);

/**
 * The real date of a template's workout: the first workout of a week on the
 * first of the chosen days, and so on. Null when there is no day for it, or
 * when that day is before the program's first.
 */
export function placeOnDate(
  { week, index }: TemplatePlace,
  { startsOn, trainingDays }: Pick<ProgramFrame, "startsOn" | "trainingDays">,
): string | null {
  const weekday = [...trainingDays].sort((a, b) => a - b)[index];
  if (weekday === undefined) return null;
  const date = addDays(startOfWeek(startsOn), week * 7 + weekday);
  return date < startsOn ? null : date;
}

/** "4 שבועות, 3 אימונים בשבוע". */
export const weeksText = (weeks: number) => (weeks === 1 ? "שבוע אחד" : weeks === 2 ? "שבועיים" : `${weeks} שבועות`);
export const perWeekText = (days: number) => (days === 1 ? "אימון אחד בשבוע" : `${days} אימונים בשבוע`);
export const lengthText = (weeks: number, days: number) => `${weeksText(weeks)}, ${perWeekText(days)}`;

/** "שבוע 1 מתוך 4", as the player reads it beside the program's name. */
export const weekOfText = (index: number, weeks: number) => (weeks === 1 ? "" : `שבוע ${index + 1} מתוך ${weeks}`);
