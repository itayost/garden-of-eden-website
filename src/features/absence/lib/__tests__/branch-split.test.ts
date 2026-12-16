import { describe, expect, it } from "vitest";

import { ALL_BRANCHES, absentBranchCounts, inPickedBranch, settledBranch } from "../branch-split";

const BRANCHES = [
  { id: "haifa", nameHe: "חיפה" },
  { id: "ka", nameHe: "קריית אתא" },
  { id: "online", nameHe: "אונליין" },
];

describe("absentBranchCounts", () => {
  it("counts players per branch in display order, a player in two branches under both", () => {
    const players = [{ branchIds: ["ka"] }, { branchIds: ["ka", "haifa"] }, { branchIds: [] }];
    expect(absentBranchCounts(players, BRANCHES)).toEqual([
      { id: "haifa", name: "חיפה", count: 1 },
      { id: "ka", name: "קריית אתא", count: 2 },
    ]);
  });

  it("leaves out a branch with no absent player", () => {
    expect(absentBranchCounts([{ branchIds: ["haifa"] }], BRANCHES).map((b) => b.id)).toEqual(["haifa"]);
  });
});

describe("inPickedBranch", () => {
  it("keeps everyone for all branches, else only the branch's players", () => {
    expect(inPickedBranch({ branchIds: [] }, ALL_BRANCHES)).toBe(true);
    expect(inPickedBranch({ branchIds: ["ka", "haifa"] }, "haifa")).toBe(true);
    expect(inPickedBranch({ branchIds: ["ka"] }, "haifa")).toBe(false);
  });
});

describe("settledBranch", () => {
  it("falls back to all branches once the picked branch has no players left", () => {
    const options = absentBranchCounts([{ branchIds: ["ka"] }], BRANCHES);
    expect(settledBranch("ka", options)).toBe("ka");
    expect(settledBranch("haifa", options)).toBe(ALL_BRANCHES);
  });
});
