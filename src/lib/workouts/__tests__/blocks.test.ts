import { describe, expect, test } from "vitest";

import { blockHow, blockLetter, groupByBlock, readBlocks, restText, type WorkoutBlock } from "@/lib/workouts/blocks";

const block = (o: Partial<WorkoutBlock> = {}): WorkoutBlock => ({ name: "", type: "regular", rounds: null, minutes: null, ...o });
const row = (order_index: number, block_index = 0, o: Record<string, unknown> = {}) => ({
  order_index,
  block_index,
  target_reps_he: null as string | null,
  target_duration_seconds: null as number | null,
  rest_seconds: null as number | null,
  ...o,
});

describe("readBlocks", () => {
  test("no list is a plain session", () => {
    expect(readBlocks(null)).toBeNull();
    expect(readBlocks([])).toBeNull();
    expect(readBlocks({ type: "superset" })).toBeNull();
  });

  test("a broken field never breaks the workout", () => {
    expect(readBlocks([{ name: "כוח", type: "superset", rounds: 4 }, { type: "new-kind", rounds: "4", minutes: -1 }, null])).toEqual([
      block({ name: "כוח", type: "superset", rounds: 4 }),
      block(),
      block(),
    ]);
  });
});

describe("groupByBlock", () => {
  test("a plain session is one group, numbered", () => {
    const groups = groupByBlock(null, [row(1), row(0)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].letter).toBe("");
    expect(groups[0].rows.map((r) => [r.code, r.row.order_index])).toEqual([["1", 0], ["2", 1]]);
  });

  test("letters follow the blocks, and each block counts from one", () => {
    const groups = groupByBlock([block(), block()], [row(0), row(1), row(2, 1)]);
    expect(groups.map((g) => g.rows.map((r) => r.code))).toEqual([["A1", "A2"], ["B1"]]);
  });

  test("a row whose block is gone lands in the last one", () => {
    const groups = groupByBlock([block(), block()], [row(0), row(1, 7)]);
    expect(groups[1].rows).toHaveLength(1);
  });

  test("an empty block is left out and the letters stay", () => {
    expect(groupByBlock([block(), block()], [row(0, 1)]).map((g) => g.letter)).toEqual(["B"]);
  });
});

describe("blockHow", () => {
  const how = (b: Partial<WorkoutBlock>, rows: ReturnType<typeof row>[]) => blockHow(groupByBlock([block(), block(b)], rows)[0]);

  test("a regular block needs no explaining", () => {
    expect(how({}, [row(0, 1)])).toBeNull();
  });

  test("a superset names the order, the rest after the last one and the rounds", () => {
    expect(how({ type: "superset", rounds: 4 }, [row(0, 1), row(1, 1, { rest_seconds: 90 })])).toBe(
      "סופרסט: B1 ואז B2\u200F, נחים 90 שניות. 4 סבבים.",
    );
  });

  test("a long circuit names only its ends", () => {
    expect(how({ type: "circuit", rounds: 1 }, [0, 1, 2, 3].map((i) => row(i, 1)))).toBe("מעגל: B1 עד B4 ברצף\u200F. סבב אחד.");
  });

  test("intervals say the work and the rest", () => {
    expect(how({ type: "interval", rounds: 6 }, [row(0, 1, { target_reps_he: "15 שנ׳", rest_seconds: 15 })])).toBe(
      "אינטרוולים: 15 שנ׳ עבודה, 15 שניות מנוחה. 6 סבבים.",
    );
  });

  test("intervals that differ send the player to each exercise", () => {
    expect(
      how({ type: "interval", rounds: 2 }, [row(0, 1, { target_reps_he: "15 שנ׳" }), row(1, 1, { target_reps_he: "30 שנ׳" })]),
    ).toBe("אינטרוולים: עובדים ונחים לפי הזמנים של כל תרגיל. 2 סבבים.");
  });

  test("the clock blocks name the minutes when there are any", () => {
    expect(how({ type: "amrap", minutes: 12 }, [row(0, 1)])).toBe("AMRAP: כמה שיותר סבבים ב-12 דקות.");
    expect(how({ type: "emom" }, [row(0, 1)])).toBe("EMOM: סט בתחילת כל דקה.");
  });
});

test("letters and rest times", () => {
  expect([0, 1, 11].map(blockLetter)).toEqual(["A", "B", "L"]);
  expect([restText(90), restText(120), restText(30, true), restText(180, true)]).toEqual(["90 שניות", "2 דקות", "30 שנ׳", "3 דק׳"]);
});
