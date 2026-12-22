import { describe, expect, it } from "vitest";

import { branchSignalTasks, signalMatrix } from "../rules/branch-signals";
import {
  onlineSessionSpan,
  onlineWeeks,
  onlineSignals,
  type OnlineInput,
  type OnlineIntakeRow,
  type OnlineSessionRow,
  type OnlineTrainee,
} from "../rules/online";

// Thursday. Its week is 2026-12-06 to 12-12; last week 11-29 to 12-05; next 12-13 to 12-19.
const THURSDAY = "2026-12-10";
const WEDNESDAY = "2026-12-09";

const trainee = (id: string, branchIds = ["online"]): OnlineTrainee => ({ id, name: `שחקן ${id}`, branchIds });

const intake = (id: string, over: Partial<OnlineIntakeRow> = {}): OnlineIntakeRow => ({
  trainee_id: id,
  submitted_at: "2026-12-08T10:00:00Z",
  doctor_reasons: [],
  doctor_cleared_at: null,
  read_at: null,
  ...over,
});

const session = (id: string, date: string, over: Partial<OnlineSessionRow> = {}): OnlineSessionRow => ({
  trainee_id: id,
  session_date: date,
  completed_at: null,
  slot_id: null,
  ...over,
});

function input(over: Partial<OnlineInput>): OnlineInput {
  return { trainees: [trainee("a")], intakes: [], sessions: [], planToday: new Set(["a"]), planNextWeek: new Set(), ...over };
}

const keysOf = (signals: ReturnType<typeof onlineSignals>) => signals.map((s) => `${s.key}:${s.branchId}`).sort();

describe("onlineSignals: intake", () => {
  it("lists a trainee waiting for the doctor under each online branch, not as unread", () => {
    const signals = onlineSignals(
      input({ trainees: [trainee("a", ["online", "online2"])], intakes: [intake("a", { doctor_reasons: ["heart"] })] }),
      WEDNESDAY,
    );
    expect(keysOf(signals)).toEqual(["online_doctor_clearance:online", "online_doctor_clearance:online2"]);
    expect(signals[0].entries[0]).toMatchObject({ id: "a", href: "/admin/users/a?tab=details", date: "2026-12-08" });
  });

  it("lists a cleared or reason-free intake as unread until someone reads it", () => {
    const cleared = intake("a", { doctor_reasons: ["heart"], doctor_cleared_at: "2026-12-09T08:00:00Z" });
    expect(keysOf(onlineSignals(input({ intakes: [cleared] }), WEDNESDAY))).toEqual(["online_intake_unread:online"]);
    const read = { ...cleared, read_at: "2026-12-09T09:00:00Z" };
    expect(onlineSignals(input({ intakes: [read] }), WEDNESDAY)).toEqual([]);
  });

  it("dates an intake by its Israel day", () => {
    const late = intake("a", { submitted_at: "2026-12-07T22:30:00Z" });
    expect(onlineSignals(input({ intakes: [late] }), WEDNESDAY)[0].entries[0].date).toBe("2026-12-08");
  });
});

describe("onlineSignals: next week", () => {
  const planned = new Set(["a"]);

  it("asks for next week from Thursday, linking the builder on its Sunday", () => {
    expect(onlineSignals(input({ planNextWeek: planned }), WEDNESDAY)).toEqual([]);
    const [signal] = onlineSignals(input({ planNextWeek: planned }), THURSDAY);
    expect(signal.key).toBe("online_week_unbuilt");
    expect(signal.entries[0]).toMatchObject({ href: "/admin/schedule/session/a?date=2026-12-13", date: "2026-12-13" });
    expect(onlineSignals(input({ planNextWeek: planned }), "2026-12-12")).toHaveLength(1);
  });

  it("is quiet once an online workout is built, but a Slot's session does not count", () => {
    const built = input({ planNextWeek: planned, sessions: [session("a", "2026-12-15")] });
    expect(onlineSignals(built, THURSDAY)).toEqual([]);
    const slotOnly = input({ planNextWeek: planned, sessions: [session("a", "2026-12-15", { slot_id: "s1" })] });
    expect(keysOf(onlineSignals(slotOnly, THURSDAY))).toEqual(["online_week_unbuilt:online"]);
  });

  it("asks nothing for a trainee whose online plan does not run next week", () => {
    expect(onlineSignals(input({}), THURSDAY)).toEqual([]);
  });
});

describe("onlineSignals: last week missed", () => {
  const lastWeek = [session("a", "2026-12-01"), session("a", "2026-12-03")];

  it("lists a trainee who finished none of last week's sessions", () => {
    const [signal] = onlineSignals(input({ sessions: lastWeek }), WEDNESDAY);
    expect(signal.key).toBe("online_week_missed");
    expect(signal.entries[0]).toMatchObject({ detail: "2 אימונים נבנו", href: "/admin/users/a", date: "2026-12-05" });
  });

  it("is quiet when one was finished last week or one is finished this week", () => {
    const doneLast = [lastWeek[0], { ...lastWeek[1], completed_at: "2026-12-03T18:00:00Z" }];
    expect(onlineSignals(input({ sessions: doneLast }), WEDNESDAY)).toEqual([]);
    const doneNow = [...lastWeek, session("a", "2026-12-07", { completed_at: "2026-12-07T18:00:00Z" })];
    expect(onlineSignals(input({ sessions: doneNow }), WEDNESDAY)).toEqual([]);
  });

  it("is quiet while the trainee waits for the doctor, who could not log", () => {
    const waiting = input({ sessions: lastWeek, intakes: [intake("a", { doctor_reasons: ["heart"] })] });
    expect(keysOf(onlineSignals(waiting, WEDNESDAY))).toEqual(["online_doctor_clearance:online"]);
  });

  it("is quiet with nothing built last week", () => {
    expect(onlineSignals(input({ sessions: [session("a", "2026-12-08")] }), WEDNESDAY)).toEqual([]);
  });

  it("counts online workouts only: a hybrid trainee's Slot sessions are the calendar's", () => {
    const slots = lastWeek.map((s) => ({ ...s, slot_id: "s1" }));
    expect(onlineSignals(input({ sessions: slots }), WEDNESDAY)).toEqual([]);
    const slotDoneNow = [...lastWeek, session("a", "2026-12-07", { slot_id: "s1", completed_at: "2026-12-07T18:00:00Z" })];
    expect(keysOf(onlineSignals(input({ sessions: slotDoneNow }), WEDNESDAY))).toEqual(["online_week_missed:online"]);
  });

  it("is quiet once the trainee's online plan no longer runs", () => {
    expect(onlineSignals(input({ sessions: lastWeek, planToday: new Set() }), WEDNESDAY)).toEqual([]);
  });
});

describe("onlineSignals on the board", () => {
  it("groups trainees per key and branch, and the board makes one task each", () => {
    const signals = onlineSignals(
      input({
        trainees: [trainee("a"), trainee("b")],
        intakes: [intake("a", { doctor_reasons: ["heart"] }), intake("b", { doctor_reasons: ["chest"] })],
      }),
      WEDNESDAY,
    );
    expect(signals).toHaveLength(1);
    const [task] = branchSignalTasks(signals, ["online"], WEDNESDAY);
    expect(task).toMatchObject({ id: "branch:online_doctor_clearance", tone: "today", title: "2 שחקני אונליין מחכים לאישור רופא" });
    expect(branchSignalTasks(signals, ["online"], "2026-12-11")[0].tone).toBe("late");
    expect(signalMatrix(signals, ["ka", "online"])).toEqual([expect.objectContaining({ counts: [0, 2] })]);
  });

  it("makes next week's task today from Friday", () => {
    const signals = onlineSignals(input({ planNextWeek: new Set(["a"]) }), THURSDAY);
    expect(branchSignalTasks(signals, ["online"], THURSDAY)[0]).toMatchObject({ tone: "soon", dueLabel: "עד ראשון" });
    expect(branchSignalTasks(signals, ["online"], "2026-12-11")[0].tone).toBe("today");
  });
});

describe("onlineSessionSpan", () => {
  it("reads last week's Sunday to next week's Saturday", () => {
    expect(onlineSessionSpan(onlineWeeks(THURSDAY))).toEqual({ from: "2026-11-29", to: "2026-12-19" });
  });
});
