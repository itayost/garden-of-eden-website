import { describe, expect, test } from "vitest";

import { makeBuilderRow } from "@/lib/utils/session-import";
import { MAX_EXERCISES_PER_SESSION } from "@/lib/validations/training-session";
import {
  addBlocks,
  addPlainRows,
  addRows,
  allRows,
  blocksToInput,
  canMoveRow,
  duplicateBlock,
  importBlocks,
  moveBlock,
  moveRow,
  newBlock,
  setBlockType,
  storedKeys,
  toBuilderBlocks,
  withStoredKeys,
  type BuilderBlock,
} from "@/lib/workouts/builder-blocks";
import type { SessionBuilderRow } from "@/types/training-session";

const row = (key: string, o: Partial<SessionBuilderRow> = {}) =>
  makeBuilderRow({ key, exerciseId: `ex-${key}`, exerciseName: key, ...o });
const block = (key: string, rows: SessionBuilderRow[], o: Partial<BuilderBlock> = {}) => ({ ...newBlock(key, "regular", rows), ...o });
const keys = (blocks: BuilderBlock[]) => blocks.map((b) => b.rows.map((r) => r.key).join(""));

describe("toBuilderBlocks and blocksToInput", () => {
  test("a plain session comes back plain", () => {
    const blocks = toBuilderBlocks(null, [row("a", { targetSets: 3 }), row("b")]);
    expect(blocks).toHaveLength(1);
    const input = blocksToInput(blocks);
    expect(input.blocks).toBeNull();
    expect(input.exercises.map((e) => [e.targetSets, e.blockIndex])).toEqual([[3, 0], [null, 0]]);
  });

  test("the rounds are the sets, and the round trip keeps the blocks", () => {
    const stored = [
      { name: "חימום", type: "regular", rounds: null, minutes: null },
      { name: "כוח", type: "superset", rounds: 4, minutes: null },
      { name: "", type: "amrap", rounds: null, minutes: 12 },
    ];
    const rows = [row("a", { targetSets: 2 }), row("b", { blockIndex: 1 }), row("c", { blockIndex: 1 }), row("d", { blockIndex: 2, targetSets: 9 })];
    const input = blocksToInput(toBuilderBlocks(stored, rows));
    expect(input.blocks).toEqual(stored);
    expect(input.exercises.map((e) => [e.blockIndex, e.targetSets])).toEqual([[0, 2], [1, 4], [1, 4], [2, null]]);
  });

  test("an empty block is not saved and the ones after it move up", () => {
    const input = blocksToInput([block("x", [], { name: "ריק" }), block("y", [row("a")], { name: "כוח" })]);
    expect(input.blocks).toHaveLength(1);
    expect(input.exercises[0].blockIndex).toBe(0);
  });

  test("a name alone is enough to be a block", () => {
    expect(blocksToInput([block("x", [row("a")], { name: "כוח" })]).blocks).not.toBeNull();
  });
});

describe("setBlockType", () => {
  test("sets become rounds and back", () => {
    const superset = setBlockType([block("x", [row("a", { targetSets: 5 })])], "x", "superset");
    expect(superset[0].rounds).toBe("5");
    expect(setBlockType(superset, "x", "regular")[0].rows[0].targetSets).toBe(5);
  });

  test("the clock starts on ten minutes", () => {
    expect(setBlockType([block("x", [])], "x", "emom")[0]).toMatchObject({ minutes: "10", rounds: "" });
  });
});

describe("moving", () => {
  const blocks = [block("x", [row("a"), row("b")]), block("y", [row("c")])];

  test("inside a block, then across to the next one", () => {
    expect(keys(moveRow(blocks, "a", 1))).toEqual(["ba", "c"]);
    expect(keys(moveRow(blocks, "b", 1))).toEqual(["a", "bc"]);
    expect(keys(moveRow(blocks, "c", -1))).toEqual(["abc", ""]);
  });

  test("the ends stay", () => {
    expect(keys(moveRow(blocks, "a", -1))).toEqual(["ab", "c"]);
    expect([canMoveRow(blocks, "a", -1), canMoveRow(blocks, "c", 1), canMoveRow(blocks, "a", 1)]).toEqual([false, false, true]);
    expect(keys(moveBlock(blocks, "x", 1))).toEqual(["c", "ab"]);
    expect(keys(moveBlock(blocks, "x", -1))).toEqual(["ab", "c"]);
  });

  test("a copy has keys of its own", () => {
    const copied = duplicateBlock(blocks, "x", (of) => `${of}2`);
    expect(keys(copied)).toEqual(["ab", "a2b2", "c"]);
    expect(copied[1].key).toBe("x2");
  });
});

describe("adding", () => {
  const full = Array.from({ length: MAX_EXERCISES_PER_SESSION - 1 }, (_, i) => row(`r${i}`));

  test("no more than a session holds, and it says how many were left out", () => {
    const result = addRows([block("x", full)], "x", [row("p"), row("q")]);
    expect(allRows(result.blocks)).toHaveLength(MAX_EXERCISES_PER_SESSION);
    expect(result.dropped).toBe(1);
    expect(addBlocks([block("x", full)], [block("y", [row("p"), row("q")]), block("z", [row("s")])])).toMatchObject({ dropped: 2 });
  });

  test("blocks take the place of an untouched empty one", () => {
    expect(keys(addBlocks([block("x", [])], [block("y", [row("a")], { type: "superset" })]).blocks)).toEqual(["a"]);
  });

  test("a plain list adds only what is missing, to a regular block at the end", () => {
    const start = [block("x", [row("a")])];
    expect(keys(addPlainRows(start, [row("a"), row("b")], "n").blocks)).toEqual(["ab"]);
    const superset = [block("x", [row("a")], { type: "superset" })];
    expect(keys(addPlainRows(superset, [row("b")], "n").blocks)).toEqual(["a", "b"]);
    expect(keys(addPlainRows(start, [row("a")], "n").blocks)).toEqual(["a"]);
  });

  test("importing: a plain list merges, blocks come whole and twice if asked twice", () => {
    let made = 0;
    const keyFor = () => `k${(made += 1)}`;
    const start = [block("x", [row("a")])];
    expect(allRows(importBlocks(start, [block("t", [row("a"), row("b")])], keyFor).blocks).map((r) => r.exerciseId)).toEqual(["ex-a", "ex-b"]);
    const kept = [block("t", [row("a")], { type: "superset" })];
    const once = importBlocks(start, kept, keyFor).blocks;
    const twice = importBlocks(once, kept, keyFor).blocks;
    expect(twice).toHaveLength(3);
    expect(new Set([...twice.map((b) => b.key), ...allRows(twice).map((r) => r.key)]).size).toBe(6);
  });
});

describe("storedKeys and withStoredKeys", () => {
  const twice = (key: string) => row(key, { exerciseId: "squat" });
  const blocks = [block("A", [twice("a"), row("b")]), block("B", [twice("c")])];
  const stored = [
    { id: "1", exerciseId: "squat" },
    { id: "2", exerciseId: "ex-b" },
    { id: "3", exerciseId: "squat" },
  ];

  test("each saved row takes its own stored id, also when an exercise is there twice", () => {
    expect(keys(withStoredKeys(blocks, storedKeys(allRows(blocks), stored)))).toEqual(["12", "3"]);
  });

  test("a row added or moved while saving is found by its key", () => {
    const edited = [block("A", [row("b"), row("new")]), block("B", [twice("c"), twice("a")])];
    expect(keys(withStoredKeys(edited, storedKeys(allRows(blocks), stored)))).toEqual(["2new", "31"]);
  });

  test("lists that do not match rename nothing", () => {
    expect(storedKeys(allRows(blocks), []).size).toBe(0);
    expect(storedKeys(allRows(blocks), [stored[1], stored[0], stored[2]]).size).toBe(0);
  });
});
