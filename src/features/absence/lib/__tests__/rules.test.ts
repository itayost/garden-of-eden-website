import { describe, expect, it } from "vitest";

import { absentPlayers, inBranches, isAway, type TraineeRecent } from "../rules";

const TODAY = "2026-12-09";

function trainee(id: string, lastTrainedOn: string, over: Partial<TraineeRecent> = {}): TraineeRecent {
  return {
    profileId: id,
    name: `שחקן ${id}`,
    phone: `+97250000000${id.length}`,
    guardianPhone: null,
    branchIds: ["ka"],
    lastTrainedOn,
    bookedAhead: false,
    frozen: false,
    arboxLinked: false,
    active: true,
    ...over,
  };
}

describe("isAway", () => {
  it("lists a player from the 14th day after the last training", () => {
    expect(isAway(trainee("a", "2026-11-26"), TODAY, false)).toBe(false);
    expect(isAway(trainee("a", "2026-11-25"), TODAY, false)).toBe(true);
  });

  it("leaves out an inactive trainee", () => {
    expect(isAway(trainee("a", "2026-11-01", { active: false }), TODAY, false)).toBe(false);
  });

  it("leaves out a player booked ahead or frozen", () => {
    expect(isAway(trainee("a", "2026-11-01", { bookedAhead: true }), TODAY, false)).toBe(false);
    expect(isAway(trainee("a", "2026-11-01", { frozen: true }), TODAY, false)).toBe(false);
  });

  it("leaves out an Arbox member while Arbox could not be read", () => {
    expect(isAway(trainee("a", "2026-11-01", { arboxLinked: true }), TODAY, true)).toBe(false);
    expect(isAway(trainee("a", "2026-11-01", { arboxLinked: true }), TODAY, false)).toBe(true);
    expect(isAway(trainee("a", "2026-11-01"), TODAY, true)).toBe(true);
  });
});

describe("absentPlayers", () => {
  it("marks a player called after the last training, under their own or the parent's phone", () => {
    const own = trainee("a", "2026-11-20", { phone: "+972500000001" });
    const parent = trainee("b", "2026-11-20", { phone: null, guardianPhone: "+972500000002" });
    const players = absentPlayers(
      [own, parent],
      [
        { trainee_phone: "+972500000001", created_at: "2026-12-01T08:00:00Z" },
        { trainee_phone: "+972500000002", created_at: "2026-12-03T08:00:00Z" },
      ],
      TODAY,
      false,
    );
    expect(players.map((p) => [p.profileId, p.calledOn])).toEqual([
      ["a", "2026-12-01"],
      ["b", "2026-12-03"],
    ]);
  });

  it("does not count a call made on or before the last training", () => {
    const [player] = absentPlayers(
      [trainee("a", "2026-11-20", { phone: "+972500000001" })],
      [{ trainee_phone: "+972500000001", created_at: "2026-11-20T10:00:00Z" }],
      TODAY,
      false,
    );
    expect(player.calledOn).toBeNull();
  });

  it("reads the call's day in Israel time", () => {
    // 22:30 UTC on the 20th is already the 21st in Israel.
    const [player] = absentPlayers(
      [trainee("a", "2026-11-20", { phone: "+972500000001" })],
      [{ trainee_phone: "+972500000001", created_at: "2026-11-20T22:30:00Z" }],
      TODAY,
      false,
    );
    expect(player.calledOn).toBe("2026-11-21");
  });

  it("puts players nobody called first, the longest away first, and counts the days", () => {
    const players = absentPlayers(
      [
        trainee("a", "2026-11-24", { phone: "+972500000001" }),
        trainee("b", "2026-11-10", { phone: "+972500000002" }),
        trainee("c", "2026-11-01", { phone: "+972500000003" }),
        trainee("d", "2026-12-05", { phone: "+972500000004" }),
      ],
      [{ trainee_phone: "+972500000003", created_at: "2026-11-15T08:00:00Z" }],
      TODAY,
      false,
    );
    expect(players.map((p) => [p.profileId, p.daysAway])).toEqual([
      ["b", 29],
      ["a", 15],
      ["c", 38],
    ]);
  });
});

describe("inBranches", () => {
  it("keeps a row of any asked branch, every row for null", () => {
    expect(inBranches({ branchIds: ["ka", "haifa"] }, ["haifa"])).toBe(true);
    expect(inBranches({ branchIds: ["ka"] }, ["haifa"])).toBe(false);
    expect(inBranches({ branchIds: [] }, null)).toBe(true);
  });
});
