import { describe, expect, test } from "vitest";
import { groupByBlock, type BlockType } from "../blocks";
import { targetChips } from "../target-chips";

const row = (over = {}) => ({
  target_sets: null,
  target_reps_he: null,
  target_load_he: null,
  target_reps: null,
  target_weight_kg: null,
  target_duration_seconds: null,
  target_distance_m: null,
  tempo: null,
  rest_seconds: null,
  order_index: 0,
  ...over,
});
const chips = (type: BlockType, rows: ReturnType<typeof row>[]) => {
  const [group] = groupByBlock(
    [{ name: "", type, rounds: 4, minutes: 10 }],
    rows.map((r, order_index) => ({ ...r, order_index })),
  );
  return rows.map((_, index) => targetChips(group, index));
};

describe("targetChips", () => {
  test("a regular block says sets, reps, load, tempo and rest", () => {
    expect(
      chips("regular", [row({ target_sets: 2, target_reps_he: "8 לצד", target_load_he: "גומייה", tempo: "3-0-1", rest_seconds: 30 })]),
    ).toEqual([["2 סטים", "8 לצד", "גומייה", "טמפו 3-0-1", "מנוחה 30 שנ׳"]]);
  });

  test("a bare number or range of reps gets its word, one is written out", () => {
    expect(chips("regular", [row({ target_sets: 1, target_reps_he: "8-10" }), row({ target_reps: 1 })])).toEqual([
      ["סט אחד", "8-10 חזרות"],
      ["חזרה אחת"],
    ]);
  });

  test("in a superset the rounds and the last rest are the block's", () => {
    const rows = [row({ target_sets: 4, target_reps_he: "8", rest_seconds: 15 }), row({ target_sets: 4, target_reps_he: "6", rest_seconds: 90 })];
    expect(chips("superset", rows)).toEqual([["8 חזרות", "מנוחה 15 שנ׳"], ["6 חזרות"]]);
  });

  test("an interval block that works alike says its times once, in the sentence", () => {
    expect(chips("interval", [row({ target_reps_he: "15 שנ׳", target_load_he: "90%", rest_seconds: 15 })])).toEqual([["90%"]]);
    expect(
      chips("interval", [row({ target_duration_seconds: 20, rest_seconds: 10 }), row({ target_duration_seconds: 40, rest_seconds: 20 })]),
    ).toEqual([
      ["20 שנ׳", "מנוחה 10 שנ׳"],
      ["40 שנ׳", "מנוחה 20 שנ׳"],
    ]);
  });
});
