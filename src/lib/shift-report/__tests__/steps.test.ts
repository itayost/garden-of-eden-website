import { describe, expect, it } from "vitest";
import { emptyCard, emptyShiftReport, type ShiftReportFormData } from "@/lib/validations/shift-report";
import { stepOneProblem, stepTwoProblem } from "../steps";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

function withTrainees(ids: string[], patch: Partial<ShiftReportFormData> = {}): ShiftReportFormData {
  return {
    ...emptyShiftReport("2026-12-03"),
    trainee_ids: ids,
    cards: Object.fromEntries(ids.map((id) => [id, emptyCard()])),
    ...patch,
  };
}

describe("stepOneProblem", () => {
  it("lets a shift with no trainees through without stars", () => {
    expect(stepOneProblem(withTrainees([]))).toBeNull();
  });

  it("asks for a Training star once trainees are picked", () => {
    expect(stepOneProblem(withTrainees([A, B]))).toBe("צריך לבחור כוכב אימון אחד או שניים");
  });

  it("takes one or two stars of the picked trainees", () => {
    expect(stepOneProblem(withTrainees([A, B], { star_ids: [A] }))).toBeNull();
    expect(stepOneProblem(withTrainees([A, B, C], { star_ids: [A, C] }))).toBeNull();
  });

  it("refuses more than two stars", () => {
    expect(stepOneProblem(withTrainees([A, B, C], { star_ids: [A, B, C] }))).toBe("אפשר לבחור עד שני כוכבי אימון");
  });

  it("does not count a star of a trainee no longer picked", () => {
    expect(stepOneProblem(withTrainees([A], { star_ids: [B] }))).toBe("צריך לבחור כוכב אימון אחד או שניים");
  });
});

describe("stepTwoProblem", () => {
  it("asks for an answer before it takes a quiet shift", () => {
    expect(stepTwoProblem(withTrainees([A]))).toBe("צריך לענות: קרה משהו שהצוות צריך לדעת?");
  });

  it("passes a quiet shift with the facility confirmed", () => {
    expect(stepTwoProblem(withTrainees([A], { has_exceptions: false }))).toBeNull();
  });

  it("asks what happened when the answer is yes", () => {
    expect(stepTwoProblem(withTrainees([A], { has_exceptions: true }))).toBe("צריך לבחור מה קרה");
  });

  it("asks who, for a kind about trainees", () => {
    const form = withTrainees([A], { has_exceptions: true, exception_kinds: ["injury"] });
    expect(stepTwoProblem(form)).toBe("צריך לבחור מי מהמתאמנים בפציעה או כאב");
  });

  it("asks what happened with parents or visitors", () => {
    const form = withTrainees([A], { has_exceptions: true, exception_kinds: ["parents"] });
    expect(stepTwoProblem(form)).toBe("צריך לכתוב מה קרה עם ההורים או המבקרים");
  });

  it("asks what the facility problem is", () => {
    const quiet = { has_exceptions: false };
    expect(stepTwoProblem(withTrainees([A], { ...quiet, facility_ok: false }))).toBe("צריך לכתוב מה הבעיה במתקן");
    expect(stepTwoProblem(withTrainees([A], { ...quiet, facility_ok: false, facility_problem: "x" }))).toBeNull();
  });
});
