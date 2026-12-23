import { describe, expect, it } from "vitest";
import { makeBuilderRow } from "@/lib/utils/session-import";
import { newBlock } from "../builder-blocks";
import { balanceGaps, weekBalance } from "../week-balance";

const row = (pattern: string | null, targetSets: number | null) =>
  makeBuilderRow({ key: `${pattern}-${targetSets}`, exerciseId: "x", exerciseName: "x", pattern, targetSets });

describe("weekBalance", () => {
  it("counts sets by side, a round block once a round", () => {
    const blocks = [
      newBlock("a", "regular", [row("hpush", 3), row("vpush", 2), row("hpull", 4), row("mob", 9), row(null, 9), row("squat", null)]),
      { ...newBlock("b", "superset", [row("lunge", 1), row("hinge", null)]), rounds: "4" },
      newBlock("c", "amrap", [row("squat", 5)]),
    ];
    expect(weekBalance(blocks)).toEqual({ push: 5, pull: 4, knee: 4, hip: 4 });
  });
});

describe("balanceGaps", () => {
  it("names a side with less than half of the one facing it", () => {
    expect(balanceGaps({ push: 9, pull: 8, knee: 14, hip: 4 })).toEqual(["hip"]);
    expect(balanceGaps({ push: 0, pull: 6, knee: 0, hip: 0 })).toEqual(["push"]);
  });
  it("lets a small difference be", () => {
    expect(balanceGaps({ push: 3, pull: 0, knee: 8, hip: 5 })).toEqual([]);
  });
});
