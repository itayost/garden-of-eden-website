import { describe, expect, it } from "vitest";
import { emptyCard, emptyShiftReport, type ShiftReportFormData } from "@/lib/validations/shift-report";
import { firstProblemStep, saveRefusal, stepOneProblems, stepTwoProblems } from "../steps";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

function withTrainees(ids: string[], patch: Partial<ShiftReportFormData> = {}): ShiftReportFormData {
  return {
    ...emptyShiftReport("2026-12-03"),
    facility_ok: true,
    trainee_ids: ids,
    cards: Object.fromEntries(ids.map((id) => [id, emptyCard()])),
    ...patch,
  };
}

const quiet = { has_exceptions: false } as const;

function withExceptions(patch: Partial<ShiftReportFormData["exceptions"]>, kinds: ShiftReportFormData["exception_kinds"]) {
  return withTrainees([A, B], {
    star_ids: [A],
    has_exceptions: true,
    exception_kinds: kinds,
    exceptions: { ...emptyShiftReport("2026-12-03").exceptions, ...patch },
  });
}

describe("stepOneProblems", () => {
  it("lets a shift with no trainees through without stars", () => {
    expect(stepOneProblems(withTrainees([]))).toEqual([]);
  });

  it("asks for a Training star once trainees are picked", () => {
    expect(stepOneProblems(withTrainees([A, B]))).toEqual([
      { field: "stars", message: "צריך לבחור כוכב אימון אחד או שניים" },
    ]);
  });

  it("takes one or two stars of the picked trainees", () => {
    expect(stepOneProblems(withTrainees([A, B], { star_ids: [A] }))).toEqual([]);
    expect(stepOneProblems(withTrainees([A, B, C], { star_ids: [A, C] }))).toEqual([]);
  });

  it("refuses more than two stars", () => {
    expect(stepOneProblems(withTrainees([A, B, C], { star_ids: [A, B, C] }))).toEqual([
      { field: "stars", message: "אפשר לבחור עד שני כוכבי אימון" },
    ]);
  });

  it("does not count a star of a trainee no longer picked", () => {
    expect(stepOneProblems(withTrainees([A], { star_ids: [B] }))[0]?.field).toBe("stars");
  });
});

describe("stepTwoProblems", () => {
  it("asks for an answer before it takes a quiet shift", () => {
    expect(stepTwoProblems(withTrainees([A]))).toEqual([
      { field: "has_exceptions", message: "צריך לענות: קרה משהו שהצוות צריך לדעת?" },
    ]);
  });

  it("passes a quiet shift with the facility confirmed", () => {
    expect(stepTwoProblems(withTrainees([A], quiet))).toEqual([]);
  });

  it("asks what happened when the answer is yes", () => {
    expect(stepTwoProblems(withTrainees([A], { has_exceptions: true }))).toEqual([
      { field: "exception_kinds", message: "צריך לבחור מה קרה" },
    ]);
  });

  it("asks who and what, for a kind about trainees", () => {
    expect(stepTwoProblems(withExceptions({}, ["injury"]))).toEqual([
      { field: "injury_trainees", message: "צריך לבחור מי מהמתאמנים" },
      { field: "injury_text", message: "צריך לכתוב מה קרה" },
    ]);
  });

  it("does not count a trainee no longer picked", () => {
    const form = withExceptions({ mood: { traineeIds: [C], text: "שקט מהרגיל" } }, ["mood"]);
    expect(stepTwoProblems(form)).toEqual([{ field: "mood_trainees", message: "צריך לבחור מי מהמתאמנים" }]);
  });

  it("takes a kind with its trainees and text", () => {
    const form = withExceptions({ discipline: { traineeIds: [B], text: " קילל " } }, ["discipline"]);
    expect(stepTwoProblems(form)).toEqual([]);
  });

  it("asks what happened with parents or visitors", () => {
    expect(stepTwoProblems(withExceptions({}, ["parents"]))).toEqual([
      { field: "parents_text", message: "צריך לכתוב מה קרה עם ההורים או המבקרים" },
    ]);
  });

  it("asks the coach to tick the facility box, or say what is wrong", () => {
    expect(stepTwoProblems(withTrainees([A], { ...quiet, facility_ok: false }))).toEqual([
      { field: "facility_problem", message: "צריך לסמן שהמתקן נשאר נקי, או לכתוב מה הבעיה" },
    ]);
    expect(stepTwoProblems(withTrainees([A], { ...quiet, facility_ok: false, facility_problem: "  " }))).toEqual([
      { field: "facility_problem", message: "צריך לסמן שהמתקן נשאר נקי, או לכתוב מה הבעיה" },
    ]);
    expect(stepTwoProblems(withTrainees([A], { ...quiet, facility_ok: false, facility_problem: "x" }))).toEqual([]);
  });

  it("lists every problem of the step at once", () => {
    const form = withTrainees([A], { has_exceptions: true, facility_ok: false });
    expect(stepTwoProblems(form).map((p) => p.field)).toEqual(["exception_kinds", "facility_problem"]);
  });
});

describe("firstProblemStep", () => {
  it("names the first step with a problem, or null", () => {
    expect(firstProblemStep(withTrainees([A]))).toBe(0);
    expect(firstProblemStep(withTrainees([A], { star_ids: [A] }))).toBe(1);
    expect(firstProblemStep(withTrainees([A], { star_ids: [A], ...quiet }))).toBeNull();
  });
});

describe("saveRefusal", () => {
  const today = "2026-12-04";
  const ready = withTrainees([A, B], { star_ids: [A], ...quiet });

  it("takes a finished report of a day in the window", () => {
    expect(saveRefusal(ready, today)).toBeNull();
    expect(saveRefusal({ ...ready, report_date: "2026-11-28" }, today)).toBeNull();
  });

  it("refuses a day outside the window", () => {
    expect(saveRefusal({ ...ready, report_date: "2026-11-27" }, today)?.code).toBe("out_of_window");
    expect(saveRefusal({ ...ready, report_date: "2026-12-05" }, today)?.code).toBe("out_of_window");
  });

  it("refuses an id that is not a uuid, or a trainee picked twice", () => {
    expect(saveRefusal({ ...ready, trainee_ids: [A, "x"] }, today)?.code).toBe("invalid");
    expect(saveRefusal({ ...ready, trainee_ids: [A, A] }, today)?.code).toBe("invalid");
    expect(saveRefusal({ ...ready, star_ids: ["x"] }, today)?.code).toBe("invalid");
    const exceptions = { ...ready.exceptions, injury: { traineeIds: ["x"], text: "" } };
    expect(saveRefusal({ ...ready, exceptions }, today)?.code).toBe("invalid");
  });

  it("refuses more trainees than one coach can train in a day", () => {
    const many = Array.from({ length: 61 }, (_, i) => `${String(i).padStart(8, "0")}-1111-4111-8111-111111111111`);
    expect(saveRefusal({ ...ready, trainee_ids: many, star_ids: [many[0]] }, today)?.code).toBe("invalid");
  });

  it("refuses a report a step check refuses, with its problems", () => {
    const refusal = saveRefusal({ ...ready, has_exceptions: null }, today);
    expect(refusal?.code).toBe("invalid");
    expect(refusal?.problems?.map((p) => p.field)).toEqual(["has_exceptions"]);
  });
});
