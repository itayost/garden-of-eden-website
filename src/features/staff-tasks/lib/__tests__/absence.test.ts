import { describe, expect, it } from "vitest";

import type { AbsentPlayer } from "@/features/absence/lib/rules";
import { absentPlayerSignals } from "../rules/absence";
import { branchSignalTasks, signalMatrix } from "../rules/branch-signals";

const TODAY = "2026-12-09";

function player(id: string, branchIds: string[], over: Partial<AbsentPlayer> = {}): AbsentPlayer {
  return {
    profileId: id,
    name: `שחקן ${id}`,
    phone: null,
    branchIds,
    lastTrainedOn: "2026-11-20",
    daysAway: 19,
    calledOn: null,
    ...over,
  };
}

describe("absentPlayerSignals", () => {
  const players = [
    player("a", ["ka"]),
    player("b", ["ka", "haifa"], { lastTrainedOn: "2026-11-10", daysAway: 29 }),
    player("c", ["haifa"], { calledOn: "2026-12-01" }),
  ];

  it("lists only players nobody called, under each of their branches", () => {
    const signals = absentPlayerSignals(players, null);
    expect(signals.map((s) => [s.branchId, s.entries.map((e) => e.id)])).toEqual([
      ["ka", ["a", "b"]],
      ["haifa", ["b"]],
    ]);
  });

  it("keeps to the branches asked for", () => {
    expect(absentPlayerSignals(players, ["haifa"]).map((s) => s.branchId)).toEqual(["haifa"]);
  });

  it("links each player to the retention tab, searched by name", () => {
    const [signal] = absentPlayerSignals([player("a", ["ka"])], null);
    expect(signal.entries[0]).toMatchObject({
      href: `/admin/retention?tab=absent&q=${encodeURIComponent("שחקן a")}`,
      detail: "לא הגיע 19 ימים, אימון אחרון ב-20.11",
      date: "2026-11-20",
    });
  });

  it("becomes one task for a coach of the branch, a player in two branches once", () => {
    const tasks = branchSignalTasks(absentPlayerSignals(players, ["ka", "haifa"]), ["ka", "haifa"], TODAY);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      id: "branch:absent_players",
      title: "2 שחקנים לא מגיעים כבר שבועיים",
      href: "/admin/retention?tab=absent",
    });
    expect(tasks[0].items.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("is a row of the admin's table, counted per branch", () => {
    const [row] = signalMatrix(absentPlayerSignals(players, null), ["ka", "haifa"]);
    expect(row).toMatchObject({ key: "absent_players", counts: [2, 1] });
  });
});
