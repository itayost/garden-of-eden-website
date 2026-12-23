import { describe, expect, it } from "vitest";
import { makeBuilderRow } from "@/lib/utils/session-import";
import { newBlock, type BuilderBlock } from "../builder-blocks";
import {
  addWeek,
  clearDay,
  copyWeek,
  dayOf,
  daySummary,
  draftChanges,
  duplicateWeek,
  isChanged,
  isTemplateChanged,
  lastBuiltWeek,
  lengthText,
  listedDays,
  MAX_PROGRAM_WEEKS,
  pasteDay,
  placeOnDate,
  programEnd,
  READY_SECTIONS,
  setDay,
  setWeekNote,
  TEMPLATE_START,
  templateDate,
  templatePlaces,
  weekIndexOf,
  type ProgramDraft,
  type ProgramFrame,
} from "../program-draft";

// 2026-12-27 is a Sunday.
const frame: ProgramFrame = {
  id: "p",
  name: "כוח",
  goal: "",
  startsOn: "2026-12-27",
  weeks: 2,
  trainingDays: [0, 2, 4],
  weekNotes: [],
  startsFrom: "blank",
};
const block = (key: string, ...exercises: string[]): BuilderBlock =>
  newBlock(key, "regular", exercises.map((id) => makeBuilderRow({ key: `${key}-${id}`, exerciseId: id, exerciseName: id })));
const draft = (days: ProgramDraft["days"], over: Partial<ProgramFrame> = {}): ProgramDraft => ({
  frame: { ...frame, ...over },
  firstDay: "2026-12-27",
  days,
});
let made = 0;
const key = () => `k${(made += 1)}`;
const names = (d: ProgramDraft, date: string) => dayOf(d, date).blocks.flatMap((b) => b.rows.map((r) => r.exerciseName));

describe("a program's weeks", () => {
  it("run Sunday to Saturday around the first day", () => {
    expect(programEnd({ startsOn: "2026-12-30", weeks: 4 })).toBe("2027-01-23");
    expect(weekIndexOf({ startsOn: "2026-12-30", weeks: 2 }, "2026-12-27")).toBe(0);
    expect(weekIndexOf({ startsOn: "2026-12-30", weeks: 2 }, "2027-01-09")).toBe(1);
    expect(weekIndexOf({ startsOn: "2026-12-30", weeks: 2 }, "2027-01-10")).toBeNull();
    expect(weekIndexOf({ startsOn: "2026-12-30", weeks: 2 }, "2026-12-26")).toBeNull();
  });
  it("list the training days and any other day with a workout", () => {
    expect(listedDays(draft({ "2026-12-28": { blocks: [block("a", "x")], label: null } }), 0)).toEqual([
      "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-31",
    ]);
    // Before the first day of training nothing is expected.
    expect(listedDays(draft({}, { startsOn: "2026-12-30" }), 0)).toEqual(["2026-12-31"]);
  });
});

describe("dayOf", () => {
  it("opens an empty day with the ready sections, or with one blank block", () => {
    expect(dayOf(draft({}, { startsFrom: "sections" }), "2026-12-27").blocks.map((b) => b.name)).toEqual([...READY_SECTIONS]);
    expect(dayOf(draft({}), "2026-12-27").blocks).toHaveLength(1);
  });
});

describe("copying", () => {
  const built = draft({
    "2026-12-27": { blocks: [block("a", "x"), block("empty")], label: "MD-5" },
    "2026-12-29": { blocks: [block("b", "y")], label: null },
    "2027-01-05": { blocks: [block("c", "z")], label: null },
  });
  it("copies a week onto the same weekdays and leaves a built day alone", () => {
    const { draft: next, copied, kept } = duplicateWeek(built, 0, key);
    expect([copied, kept]).toEqual([1, 1]);
    expect(names(next, "2027-01-03")).toEqual(["x"]);
    expect(names(next, "2027-01-05")).toEqual(["z"]);
    // The game's label and the empty block stay behind; the keys are new.
    expect(next.days["2027-01-03"].label).toBeNull();
    expect(next.days["2027-01-03"].blocks).toHaveLength(1);
    expect(next.days["2027-01-03"].blocks[0].rows[0].key).not.toBe("a-x");
  });
  it("adds a week when the last one is duplicated, up to the longest program", () => {
    const { draft: next, copied } = duplicateWeek(built, 1, key);
    expect([next.frame?.weeks, copied]).toEqual([3, 1]);
    expect(names(next, "2027-01-12")).toEqual(["z"]);
    const longest = draft({}, { weeks: MAX_PROGRAM_WEEKS });
    expect(addWeek(longest)).toBe(longest);
    expect(duplicateWeek(longest, MAX_PROGRAM_WEEKS - 1, key).copied).toBe(0);
  });
  it("copies from the week before the first one shown", () => {
    const week: ProgramDraft = { frame: null, firstDay: "2027-01-03", days: built.days };
    expect(copyWeek(week, -1, 0, key).copied).toBe(1);
  });
  it("pastes a day into an empty one, and after what a built one holds", () => {
    const source = built.days["2026-12-27"].blocks;
    expect(names(pasteDay(built, source, "2026-12-30", key).draft, "2026-12-30")).toEqual(["x"]);
    expect(names(pasteDay(built, source, "2026-12-29", key).draft, "2026-12-29")).toEqual(["y", "x"]);
  });
});

describe("draftChanges", () => {
  const saved = draft({ "2026-12-27": { blocks: [block("a", "x")], label: null } });
  const stored = new Set(["2026-12-27"]);
  it("finds nothing in an untouched draft, or in an empty block somebody named", () => {
    expect(isChanged(draftChanges(saved, saved, stored))).toBe(false);
    const named = setDay(saved, "2026-12-29", { blocks: [{ ...block("n"), name: "חימום" }] });
    expect(isChanged(draftChanges(named, saved, stored))).toBe(false);
  });
  it("names the changed days and the stored ones whose workout is gone", () => {
    const next = setDay(saved, "2026-12-29", { blocks: [block("b", "y")] });
    expect(draftChanges(next, saved, stored)).toEqual({ frame: false, days: ["2026-12-29"], removed: [] });
    expect(draftChanges(clearDay(saved, "2026-12-27"), saved, stored).removed).toEqual(["2026-12-27"]);
    expect(draftChanges(setDay(saved, "2026-12-27", { blocks: [block("e")] }), saved, stored).removed).toEqual(["2026-12-27"]);
    // Built and emptied before it was ever saved: nothing to write.
    expect(isChanged(draftChanges(clearDay(next, "2026-12-29"), saved, stored))).toBe(false);
  });
  it("sees a change to the program itself", () => {
    const next = { ...saved, frame: setWeekNote(saved.frame!, 1, "עומס") };
    expect(next.frame.weekNotes).toEqual(["", "עומס"]);
    expect(draftChanges(next, saved, stored).frame).toBe(true);
  });
});

describe("templates", () => {
  const built = draft({
    "2026-12-29": { blocks: [block("a", "x")], label: null },
    "2026-12-31": { blocks: [block("b", "y")], label: null },
    "2027-01-04": { blocks: [block("c", "z")], label: null },
  });
  it("have something to save when a workout is only taken out", () => {
    expect(isTemplateChanged(built, built)).toBe(false);
    expect(isTemplateChanged(clearDay(built, "2026-12-31"), built)).toBe(true);
    expect(isTemplateChanged(setDay(built, "2026-12-31", { blocks: [block("e")] }), built)).toBe(true);
    // Added and taken out again before a save.
    const added = setDay(built, "2027-01-05", { blocks: [block("d", "w")] });
    expect(isTemplateChanged(added, built)).toBe(true);
    expect(isTemplateChanged(clearDay(added, "2027-01-05"), built)).toBe(false);
  });
  it("keep each week's workouts in their order", () => {
    expect(templatePlaces(built).map(({ week, index }) => [week, index])).toEqual([[0, 0], [0, 1], [1, 0]]);
    expect(templateDate({ week: 1, index: 2 })).toBe("2000-01-11");
    expect(templateDate({ week: 0, index: 0 })).toBe(TEMPLATE_START);
  });
  it("land on the chosen days, in order, never before the first day", () => {
    const at = { startsOn: "2026-12-29", trainingDays: [4, 0] };
    expect(placeOnDate({ week: 0, index: 0 }, at)).toBeNull();
    expect(placeOnDate({ week: 0, index: 1 }, at)).toBe("2026-12-31");
    expect(placeOnDate({ week: 1, index: 0 }, at)).toBe("2027-01-03");
    expect(placeOnDate({ week: 1, index: 2 }, at)).toBeNull();
  });
  it("know the last week that holds something", () => {
    expect(lastBuiltWeek(built)).toBe(1);
    expect(lastBuiltWeek(draft({}))).toBe(-1);
  });
});

describe("words", () => {
  it("sum up a closed day by its blocks", () => {
    expect(daySummary([{ ...block("a", "x"), name: "חימום" }, block("e"), { ...block("b", "y", "z"), name: "כוח" }])).toBe("A חימום · B כוח · 3 תרגילים");
    expect(daySummary([block("a", "x")])).toBe("תרגיל אחד");
  });
  it("say how long a program is", () => {
    expect(lengthText(4, 3)).toBe("4 שבועות, 3 אימונים בשבוע");
    expect(lengthText(1, 1)).toBe("שבוע אחד, אימון אחד בשבוע");
  });
});
