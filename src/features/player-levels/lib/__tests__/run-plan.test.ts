import { describe, expect, it } from "vitest";
import type { RosterAttendance } from "@/lib/attendance/types";
import type { LevelStatusRow } from "../types";
import { planLevelRun } from "../run-plan";
import type { TraineeWeeks } from "../week-tally";

const row = (date: string): RosterAttendance => ({
  date,
  startTime: "17:00",
  focus: null,
  slotId: `s-${date}`,
  counts: true,
  lateCancel: false,
  trainerFirstNames: [],
});

const empty: TraineeWeeks = { roster: [], arboxDates: [], arboxLinked: false, branchIds: [], freezes: [], plans: [] };
const W1 = "2026-12-06";
const W2 = "2026-12-13";
const NOW = "2026-12-20";

function run(weeksOf: Record<string, TraineeWeeks>, statuses: LevelStatusRow[] = []) {
  return planLevelRun({
    weeks: [W1, W2],
    currentWeek: NOW,
    traineeIds: Object.keys(weeksOf),
    statuses: new Map(statuses.map((s) => [s.trainee_id, s])),
    weeksOf: (id) => weeksOf[id] ?? empty,
  });
}

describe("planLevelRun", () => {
  it("scores each finished week and carries the streak", () => {
    const plan = run({
      a: { ...empty, roster: [row("2026-12-07"), row("2026-12-14")], arboxDates: ["2026-12-21"] },
      b: empty,
    });
    expect(plan.points.map((p) => [p.trainee_id, p.source, p.points])).toEqual([
      ["a", "week:2026-12-06", 10],
      ["a", "week:2026-12-13", 10],
    ]);
    const a = plan.statuses.find((s) => s.trainee_id === "a");
    expect(a).toMatchObject({ streak_weeks: 2, through_week: W2, week_start: NOW, week_arbox_dates: ["2026-12-21"] });
    expect(plan.statuses.find((s) => s.trainee_id === "b")).toMatchObject({ streak_weeks: 0, through_week: W2 });
    expect(plan.weeks).toEqual([
      { week_start: W1, trainees: 2, rows_written: 1 },
      { week_start: W2, trainees: 2, rows_written: 1 },
    ]);
  });

  it("skips a week the Trainee was already counted through", () => {
    const status: LevelStatusRow = {
      trainee_id: "a",
      streak_weeks: 5,
      through_week: W1,
      week_start: W2,
      week_target: 1,
      week_arbox_dates: [],
    };
    const plan = run({ a: { ...empty, roster: [row("2026-12-14")] } }, [status]);
    expect(plan.points).toHaveLength(1);
    expect(plan.points[0]).toMatchObject({ source: "week:2026-12-13", points: 12 });
    expect(plan.statuses[0].streak_weeks).toBe(6);
  });

  it("excuses an Arbox member's week when Arbox shows nobody", () => {
    const plan = run({
      a: { ...empty, roster: [row("2026-12-07"), row("2026-12-14")] },
      h: { ...empty, arboxLinked: true, arboxDates: ["2026-12-15"] },
    });
    const h = plan.statuses.find((s) => s.trainee_id === "h");
    expect(plan.points.filter((p) => p.trainee_id === "h").map((p) => p.source)).toEqual(["week:2026-12-13"]);
    expect(h).toMatchObject({ streak_weeks: 1 });
  });

  it("misses an Arbox member's week when others came through Arbox", () => {
    const status: LevelStatusRow = {
      trainee_id: "h",
      streak_weeks: 4,
      through_week: null,
      week_start: null,
      week_target: 1,
      week_arbox_dates: [],
    };
    const plan = run(
      {
        h: { ...empty, arboxLinked: true },
        other: { ...empty, arboxLinked: true, arboxDates: ["2026-12-08", "2026-12-15"] },
      },
      [status],
    );
    expect(plan.statuses.find((s) => s.trainee_id === "h")?.streak_weeks).toBe(0);
  });

  it("excuses a week nobody trained in", () => {
    const status: LevelStatusRow = {
      trainee_id: "a",
      streak_weeks: 5,
      through_week: null,
      week_start: null,
      week_target: 1,
      week_arbox_dates: [],
    };
    const plan = run({ a: { ...empty, roster: [row("2026-12-14")] } }, [status]);
    expect(plan.points[0].detail).toMatchObject({ outcome: "excused", streak_after: 5 });
    expect(plan.statuses[0].streak_weeks).toBe(6);
  });
});

describe("a branch's closed week", () => {
  it("is excused at a closed branch while another branch trains", () => {
    const haifa: TraineeWeeks = { ...empty, branchIds: ["haifa"], roster: [row("2026-12-07"), row("2026-12-14")] };
    const kiryat: TraineeWeeks = { ...empty, branchIds: ["kiryat"] };
    const standing: LevelStatusRow = {
      trainee_id: "kiryat",
      streak_weeks: 9,
      through_week: null,
      week_start: null,
      week_target: 1,
      week_arbox_dates: [],
    };
    const plan = run({ haifa, kiryat }, [standing]);
    expect(plan.statuses.find((s) => s.trainee_id === "kiryat")).toMatchObject({ streak_weeks: 9, through_week: W2 });
  });

  it("is missed at a branch where others trained", () => {
    const mate: TraineeWeeks = { ...empty, branchIds: ["kiryat"], roster: [row("2026-12-07"), row("2026-12-14")] };
    const kiryat: TraineeWeeks = { ...empty, branchIds: ["kiryat"] };
    const standing: LevelStatusRow = {
      trainee_id: "kiryat",
      streak_weeks: 9,
      through_week: null,
      week_start: null,
      week_target: 1,
      week_arbox_dates: [],
    };
    const plan = run({ mate, kiryat }, [standing]);
    expect(plan.statuses.find((s) => s.trainee_id === "kiryat")?.streak_weeks).toBeLessThan(9);
  });
});
