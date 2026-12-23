import { describe, expect, it } from "vitest";
import { makeBuilderRow } from "@/lib/utils/session-import";
import { saveProgramSchema } from "@/lib/validations/training-program";
import { newBlock } from "@/lib/workouts/builder-blocks";
import { draftChanges, isChanged, setDay, type ProgramDraft } from "@/lib/workouts/program-draft";
import type { TrainingSession } from "@/types/training-session";
import { afterSave, boardDraft, bringInto, defaultDays, defaultStart, meansText, saveInput, targetBlock } from "../board-state";

const EXERCISE = "11111111-1111-4111-8111-111111111111";
const ROW = "22222222-2222-4222-8222-222222222222";
const SESSION = "33333333-3333-4333-8333-333333333333";
const TRAINEE = "44444444-4444-4444-8444-444444444444";
const PROGRAM = "55555555-5555-4555-8555-555555555555";

const row = (key: string) => makeBuilderRow({ key, exerciseId: EXERCISE, exerciseName: "סקוואט", targetSets: 3 });
const session = {
  id: SESSION,
  session_date: "2026-12-27",
  day_label: "MD-3",
  blocks: null,
  exercises: [{ id: ROW, exercise_id: EXERCISE, order_index: 0, block_index: 0, target_sets: 3, exercise: null }],
} as unknown as TrainingSession;
const frame: ProgramDraft["frame"] = {
  id: PROGRAM,
  name: "כוח",
  goal: "",
  startsOn: "2026-12-27",
  weeks: 2,
  trainingDays: [0, 2],
  weekNotes: [],
  startsFrom: "blank",
};
const board = () => boardDraft({ frame, firstDay: "2026-12-27", sessions: [session] });
const keyFor = (of: string) => `copy-${of}`;

describe("a program between the database and the screen", () => {
  it("opens with nothing to save", () => {
    const { draft, stored } = board();
    expect(isChanged(draftChanges(draft, draft, new Set(Object.keys(stored))))).toBe(false);
    expect(draft.days["2026-12-27"].label).toBe("MD-3");
  });

  it("sends the changed days only, and a stored row by its id", () => {
    const { draft: saved, stored } = board();
    const draft = setDay(saved, "2026-12-27", { blocks: [newBlock("a", "regular", [row("fresh"), row(ROW)])] });
    const input = saveInput(TRAINEE, draft, draftChanges(draft, saved, new Set(Object.keys(stored))), stored);
    expect(input.days).toHaveLength(1);
    expect(input.days[0].exercises.map((exercise) => exercise.id)).toEqual([null, ROW]);
    expect(saveProgramSchema.safeParse(input).success).toBe(true);
  });

  it("sends the workout to delete when its day was emptied", () => {
    const { draft: saved, stored } = board();
    const draft = setDay(saved, "2026-12-27", { blocks: [newBlock("a")] });
    const changes = draftChanges(draft, saved, new Set(Object.keys(stored)));
    expect(saveInput(TRAINEE, draft, changes, stored)).toMatchObject({ days: [], removed: [SESSION] });
  });

  it("is saved after a save, with the rows under their stored ids", () => {
    const { draft: saved, stored } = board();
    const sent = setDay(saved, "2026-12-29", { blocks: [newBlock("a", "regular", [row("fresh")])] });
    const result = { programId: PROGRAM, days: [{ date: "2026-12-29", sessionId: "s2", rows: [{ id: "r2", exerciseId: EXERCISE }] }] };
    const after = afterSave(sent, sent, stored, [], result);
    expect(after.draft.days["2026-12-29"].blocks[0].rows[0].key).toBe("r2");
    expect(after.stored["2026-12-29"]).toEqual({ sessionId: "s2", rowIds: ["r2"] });
    expect(isChanged(draftChanges(after.draft, after.saved, new Set(Object.keys(after.stored))))).toBe(false);
  });

  it("keeps an edit made while saving, still unsaved", () => {
    const { draft: saved, stored } = board();
    const sent = setDay(saved, "2026-12-29", { blocks: [newBlock("a", "regular", [row("fresh")])] });
    const now = setDay(sent, "2026-12-29", { blocks: [newBlock("a", "regular", [row("fresh"), row("later")])] });
    const result = { programId: PROGRAM, days: [{ date: "2026-12-29", sessionId: "s2", rows: [{ id: "r2", exerciseId: EXERCISE }] }] };
    const after = afterSave(now, sent, stored, [], result);
    expect(after.draft.days["2026-12-29"].blocks[0].rows.map((one) => one.key)).toEqual(["r2", "later"]);
    expect(draftChanges(after.draft, after.saved, new Set(Object.keys(after.stored))).days).toEqual(["2026-12-29"]);
  });

  it("refuses a day outside the program's weeks", () => {
    const { draft: saved, stored } = board();
    const draft = setDay(saved, "2027-01-10", { blocks: [newBlock("a", "regular", [row("fresh")])] });
    const input = saveInput(TRAINEE, draft, draftChanges(draft, saved, new Set(Object.keys(stored))), stored);
    expect(saveProgramSchema.safeParse(input).success).toBe(false);
  });
});

describe("bringing exercises in", () => {
  it("takes the place of waiting sections, and joins a built day", () => {
    const incoming = [{ ...newBlock("b", "superset", [row("x")]), name: "כוח" }];
    const waiting = { blocks: [{ ...newBlock("s"), name: "חימום" }], label: null };
    expect(bringInto(waiting, incoming, keyFor).blocks.map((block) => block.name)).toEqual(["כוח"]);
    const built = { blocks: [newBlock("s", "regular", [row("y")])], label: null };
    expect(bringInto(built, incoming, keyFor).blocks).toHaveLength(2);
  });

  it("goes to the marked block, else the first empty one, else the last", () => {
    const blocks = [newBlock("a", "regular", [row("x")]), newBlock("b"), newBlock("c")];
    expect(targetBlock(blocks, "c")).toBe("c");
    expect(targetBlock(blocks, "gone")).toBe("b");
    expect(targetBlock(blocks.slice(0, 1), null)).toBe("a");
  });
});

describe("a new program", () => {
  const programs = [{ id: "p", name: "כוח", startsOn: "2026-12-29", weeks: 2 }];
  it("starts next Sunday, or in the week on screen when it is ahead", () => {
    expect(defaultStart([], "2026-12-20", "2026-12-23")).toBe("2026-12-27");
    expect(defaultStart([], "2027-01-17", "2026-12-23")).toBe("2027-01-17");
    expect(defaultStart([], "2026-12-20", "2026-12-20")).toBe("2026-12-20");
  });
  it("starts after a program that holds that week", () => {
    expect(defaultStart(programs, "2026-12-20", "2026-12-23")).toBe("2027-01-10");
  });
  it("goes by what the trainee said in the intake", () => {
    expect(defaultDays({ sessionsPerWeek: "2" })).toHaveLength(2);
    expect(defaultDays({ sessionsPerWeek: null })).toHaveLength(3);
    expect(meansText({ sessionsPerWeek: "3", sessionLength: "60" })).toBe("בשאלון: 3 אימונים בשבוע, שעה לאימון");
    expect(meansText({ sessionsPerWeek: null, sessionLength: null })).toBeNull();
  });
});
