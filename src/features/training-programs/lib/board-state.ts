import { isDayLabel } from "@/lib/schedule/training-week";
import { addDays } from "@/lib/utils/iso-date";
import { startOfWeek } from "@/lib/utils/schedule-week";
import { sessionToBuilderRows, templateToBuilderRows } from "@/lib/utils/session-import";
import type { SaveProgramInput, SaveProgramTemplateInput } from "@/lib/validations/training-program";
import {
  allRows,
  blocksToInput,
  importBlocks,
  storedKeys,
  toBuilderBlocks,
  withFreshKeys,
  withStoredKeys,
  type AddResult,
  type BuilderBlock,
} from "@/lib/workouts/builder-blocks";
import {
  hasRows,
  programEnd,
  TEMPLATE_START,
  templateDate,
  type DraftChanges,
  type DraftDay,
  type ProgramDraft,
  type TemplatePlace,
} from "@/lib/workouts/program-draft";
import type { TrainingSession } from "@/types/training-session";
import type { ProgramBoardData, ProgramSummary, ProgramTemplate, TrainingMeans } from "./types";

/** Between what the database holds and the draft on the program screen. Pure. */

/** The stored workout of a day, and which rows it has. */
export interface StoredDay {
  sessionId: string;
  rowIds: readonly string[];
}
export type StoredDays = Readonly<Record<string, StoredDay>>;

export const sessionsByDay = (sessions: readonly TrainingSession[]): Readonly<Record<string, TrainingSession>> =>
  Object.fromEntries(sessions.map((session) => [session.session_date, session]));

/** The screen's draft as the trainee's weeks are stored. */
export function boardDraft({ frame, firstDay, sessions }: Pick<ProgramBoardData, "frame" | "firstDay" | "sessions">): {
  draft: ProgramDraft;
  stored: StoredDays;
} {
  return {
    draft: {
      frame,
      firstDay,
      days: Object.fromEntries(
        sessions.map((session): [string, DraftDay] => [
          session.session_date,
          { blocks: toBuilderBlocks(session.blocks, sessionToBuilderRows(session)), label: session.day_label ?? null },
        ]),
      ),
    },
    stored: Object.fromEntries(
      sessions.map((session) => [
        session.session_date,
        { sessionId: session.id, rowIds: session.exercises.map((exercise) => exercise.id) },
      ]),
    ),
  };
}

/** What a save sends: the frame, the changed days and the workouts taken off. */
export function saveInput(
  traineeId: string,
  draft: ProgramDraft,
  changes: DraftChanges,
  stored: StoredDays,
): SaveProgramInput {
  return {
    traineeId,
    program: draft.frame,
    days: changes.days.map((date) => {
      const { blocks, label } = draft.days[date];
      const input = blocksToInput(blocks);
      const known = new Set(stored[date]?.rowIds);
      const rows = allRows(blocks);
      return {
        date,
        label: isDayLabel(label) ? label : null,
        blocks: input.blocks,
        // A stored row says which one it is, so what the trainee logged on it stays with it.
        exercises: input.exercises.map((exercise, index) => ({
          ...exercise,
          id: known.has(rows[index].key) ? rows[index].key : null,
        })),
      };
    }),
    removed: changes.removed.map((date) => stored[date].sessionId),
  };
}

interface SaveResult {
  programId: string | null;
  days: readonly { date: string; sessionId: string; rows: { id: string; exerciseId: string }[] }[];
}

/**
 * The screen after a save: `sent` is the draft that was sent, `now` the one on
 * the screen when the answer came. The rows take their stored ids, and an edit
 * made meanwhile stays, still unsaved.
 */
export function afterSave(
  now: ProgramDraft,
  sent: ProgramDraft,
  stored: StoredDays,
  removed: readonly string[],
  result: SaveResult,
): { draft: ProgramDraft; saved: ProgramDraft; stored: StoredDays } {
  const keysOf = new Map(result.days.map((day) => [day.date, storedKeys(allRows(sent.days[day.date].blocks), day.rows)]));
  const rename = (date: string, day: DraftDay): DraftDay => {
    const keys = keysOf.get(date);
    return keys ? { ...day, blocks: withStoredKeys(day.blocks, keys) } : day;
  };
  const frame = sent.frame && { ...sent.frame, id: result.programId };
  const saved: ProgramDraft = {
    ...sent,
    frame,
    days: Object.fromEntries(Object.entries(sent.days).map(([date, day]) => [date, rename(date, day)])),
  };
  return {
    saved,
    draft: {
      ...now,
      frame: now.frame === sent.frame ? frame : now.frame && { ...now.frame, id: result.programId },
      // An untouched day is the very object that was saved: that is how a change is told.
      days: Object.fromEntries(
        Object.entries(now.days).map(([date, day]) => [date, day === sent.days[date] ? saved.days[date] : rename(date, day)]),
      ),
    },
    stored: {
      ...Object.fromEntries(Object.entries(stored).filter(([date]) => !removed.includes(date))),
      ...Object.fromEntries(
        result.days.map((day) => [day.date, { sessionId: day.sessionId, rowIds: day.rows.map((row) => row.id) }]),
      ),
    },
  };
}

/** A program template on the made-up dates its draft lives on. */
export const templateDraft = (template: ProgramTemplate): ProgramDraft => ({
  frame: {
    id: template.id,
    name: template.name,
    goal: template.goal,
    startsOn: TEMPLATE_START,
    weeks: template.weeks,
    trainingDays: Array.from({ length: template.daysPerWeek }, (_, index) => index),
    weekNotes: template.weekNotes,
    startsFrom: template.startsFrom,
  },
  firstDay: TEMPLATE_START,
  days: Object.fromEntries(
    template.days.map((day): [string, DraftDay] => [
      templateDate(day),
      { blocks: toBuilderBlocks(day.blocks, templateToBuilderRows(day)), label: null },
    ]),
  ),
});

/** A draft's workouts as a template is saved. */
export const templateDays = (places: readonly (TemplatePlace & { blocks: BuilderBlock[] })[]): SaveProgramTemplateInput["days"] =>
  places.map(({ week, index, blocks }) => ({ week, index, ...blocksToInput(blocks) }));

/** Something brought into a day: into an empty one in place of its waiting sections, else after what is there. */
export const bringInto = (day: DraftDay, incoming: readonly BuilderBlock[], keyFor: (of: string) => string): AddResult =>
  hasRows(day) ? importBlocks(day.blocks, incoming, keyFor) : { blocks: withFreshKeys(incoming, keyFor), dropped: 0 };

/** Which block an exercise from the library goes into: the marked one, else the first that waits, else the last. */
export const targetBlock = (blocks: readonly BuilderBlock[], marked: string | null): string =>
  (blocks.find((block) => block.key === marked) ?? blocks.find((block) => block.rows.length === 0) ?? blocks[blocks.length - 1])
    .key;

/** Where a new program is offered to start: the week on screen when it is still ahead and free, else the first free one. */
export function defaultStart(programs: readonly ProgramSummary[], shownWeek: string, today: string): string {
  const thisWeek = startOfWeek(today);
  const from = shownWeek > thisWeek ? shownWeek : today === thisWeek ? today : addDays(thisWeek, 7);
  const taken = (sunday: string) =>
    programs.find((program) => sunday <= programEnd(program) && sunday >= startOfWeek(program.startsOn));
  const next = (sunday: string): string => {
    const program = taken(sunday);
    return program ? next(addDays(programEnd(program), 1)) : sunday;
  };
  return next(from);
}

const DAYS_FOR: Record<string, number[]> = { "1": [0], "2": [0, 3], "3": [0, 2, 4], "4": [0, 1, 3, 4] };

/** Training days to start from, as many as the trainee said they can. */
export const defaultDays = ({ sessionsPerWeek }: Pick<TrainingMeans, "sessionsPerWeek">) => DAYS_FOR[sessionsPerWeek ?? ""] ?? DAYS_FOR["3"];

const HOW_OFTEN: Record<string, string> = { "1": "אימון אחד בשבוע", "2": "2 אימונים בשבוע", "3": "3 אימונים בשבוע", "4": "4 אימונים בשבוע ויותר" };
const HOW_LONG: Record<string, string> = { "30": "חצי שעה לאימון", "45": "45 דקות לאימון", "60": "שעה לאימון", "90": "יותר משעה לאימון" };

/** "בשאלון: 3 אימונים בשבוע, שעה לאימון"; null when they did not say. */
export function meansText({ sessionsPerWeek, sessionLength }: Pick<TrainingMeans, "sessionsPerWeek" | "sessionLength">): string | null {
  const said = [HOW_OFTEN[sessionsPerWeek ?? ""], HOW_LONG[sessionLength ?? ""]].filter(Boolean);
  return said.length > 0 ? `בשאלון: ${said.join(", ")}` : null;
}
