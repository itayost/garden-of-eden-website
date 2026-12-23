import { describe, expect, test } from "vitest";
import { earlierNotes, shiftReportFacts } from "../shift-notes";
import { ME, OTHER, shiftReport } from "./fixtures";

const NAME = "אורי ישראלי";
const TRAINEE = { traineeId: ME, fullName: NAME, weekStart: "2026-11-13", lastSentWeek: null };
const note = (id: string, date: string, details: string) =>
  shiftReport({ id, report_date: date, worked_on_trainee_ids: [ME], worked_on_per_trainee: { [ME]: { details } } });

describe("earlierNotes", () => {
  test("gives the three newest texts about the player, without the name", () => {
    const notes = earlierNotes(
      [
        note("a", "2026-10-11", "ראשון"),
        note("b", "2026-10-18", "שני"),
        note("c", "2026-10-25", "שלישי"),
        note("d", "2026-11-01", "אורי שחקן טכני"),
      ],
      TRAINEE,
    );
    expect(notes.map((n) => n.text)).toEqual(["{שם} שחקן טכני", "שלישי", "שני"]);
    expect(notes[0]).toMatchObject({ date: "2026-11-01", source: "דוח משמרת, המאמן יוסי" });
  });

  test("leaves out medical texts, other children's texts and reports with a sensitive entry", () => {
    const notes = earlierNotes(
      [
        note("a", "2026-10-11", "הרגיש כאבים ברגל"),
        shiftReport({ id: "b", report_date: "2026-10-12", worked_on_trainee_ids: [ME, OTHER], worked_on_details: "על שניהם" }),
        { ...note("c", "2026-10-13", "עבד יפה"), mental_state_trainee_ids: [ME] },
      ],
      TRAINEE,
    );
    expect(notes).toEqual([]);
  });

  test("says when each was written, and whether a sent report could already use it", () => {
    const notes = earlierNotes(
      [note("a", "2026-10-22", "ישן"), note("b", "2026-10-23", "עוד שבוע"), note("c", "2026-11-06", "חדש")],
      { ...TRAINEE, lastSentWeek: "2026-10-30" },
    );
    expect(notes.map((n) => [n.text, n.when, n.told])).toEqual([
      ["חדש", "בשבועות האחרונים", false],
      ["עוד שבוע", "בשבועות האחרונים", true],
      ["ישן", "באוקטובר", true],
    ]);
  });
});

describe("shiftReportFacts with free text", () => {
  test("a text about pain stays out, its topics stay in and the report is held", () => {
    const facts = shiftReportFacts(
      [
        shiftReport({
          worked_on_trainee_ids: [ME],
          worked_on_per_trainee: { [ME]: { details: "הרגיש כאבים, לא התאמן", categories: ["סריקות"] } },
        }),
      ],
      ME,
      NAME,
    );
    expect(facts.workedOn[0].items).toEqual(["סריקות"]);
    expect(facts.holds).toEqual([{ code: "sensitive", text: "דוח משמרת מ-17/11 מזכיר כאב או פציעה" }]);
  });

  test("the player's name in a coach's text becomes the placeholder", () => {
    const facts = shiftReportFacts([note("a", "2026-11-17", "לאורי יש בעיטה טובה")], ME, NAME);
    expect(facts.workedOn[0].items).toEqual(["ל{שם} יש בעיטה טובה"]);
    expect(facts.holds).toEqual([]);
  });
});
