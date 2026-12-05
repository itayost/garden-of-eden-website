import { describe, expect, it } from "vitest";
import { emptyCard, emptyShiftReport, type ShiftReportFormData } from "@/lib/validations/shift-report";
import { columnsToForm, formToColumns, type ShiftReportColumns } from "../report-columns";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

function form(patch: Partial<ShiftReportFormData> = {}): ShiftReportFormData {
  return { ...emptyShiftReport("2026-12-03"), ...patch };
}

function twoTrainees(): ShiftReportFormData {
  return form({
    trainee_ids: [A, B],
    cards: {
      [A]: { ...emptyCard(), topics: ["כוח מתפרץ", "יציבות"], text: " ניתורים. צריך לשפר נחיתה " },
      [B]: { ...emptyCard(), isNew: true, improved: true, video: true, praise: true, praiseText: "כל הכבוד על ההתמדה" },
    },
    star_ids: [B],
  });
}

describe("formToColumns: step 1", () => {
  it("writes every picked trainee under worked on, with topics and trimmed text", () => {
    const row = formToColumns(twoTrainees());
    expect(row.has_worked_on_focus).toBe(true);
    expect(row.worked_on_trainee_ids).toEqual([A, B]);
    expect(row.worked_on_per_trainee).toEqual({
      [A]: { details: "ניתורים. צריך לשפר נחיתה", categories: ["כוח מתפרץ", "יציבות"] },
      [B]: { details: "", categories: [] },
    });
    expect(row.worked_on_details).toBeNull();
  });

  it("turns each toggle into its own category", () => {
    const row = formToColumns(twoTrainees());
    expect(row.trained_new_trainees).toBe(true);
    expect(row.new_trainees_ids).toEqual([B]);
    expect(row.new_trainees_per_trainee).toEqual({ [B]: { details: "" } });
    expect(row.has_achievements).toBe(true);
    expect(row.achievements_trainee_ids).toEqual([B]);
    expect(row.achievements_per_trainee).toEqual({ [B]: { details: "", categories: [] } });
    expect(row.has_video_feedback).toBe(true);
    expect(row.video_feedback_trainee_ids).toEqual([B]);
    expect(row.has_praise).toBe(true);
    expect(row.praise_per_trainee).toEqual({ [B]: { details: "כל הכבוד על ההתמדה" } });
  });

  it("writes the Training stars, only of picked trainees", () => {
    expect(formToColumns(twoTrainees()).training_star_ids).toEqual([B]);
    expect(formToColumns({ ...twoTrainees(), star_ids: [C, A] }).training_star_ids).toEqual([A]);
  });

  it("ignores a card of a trainee no longer picked", () => {
    const row = formToColumns({ ...twoTrainees(), trainee_ids: [A], star_ids: [A] });
    expect(row.worked_on_trainee_ids).toEqual([A]);
    expect(row.praise_trainee_ids).toEqual([]);
    expect(row.has_praise).toBe(false);
  });

  it("keeps the details an earlier version of the report wrote for a toggle that is still on", () => {
    const previous = {
      achievements_per_trainee: { [B]: { details: "שיפור בכדרור", categories: ["כדרור"] } },
      video_feedback_per_trainee: { [B]: { details: "תרגיל חישוקים" } },
    };
    const row = formToColumns(twoTrainees(), previous);
    expect(row.achievements_per_trainee).toEqual({ [B]: { details: "שיפור בכדרור", categories: ["כדרור"] } });
    expect(row.video_feedback_per_trainee).toEqual({ [B]: { details: "תרגיל חישוקים" } });
  });

  it("never writes the limitations question", () => {
    const row = formToColumns(twoTrainees());
    expect(row).not.toHaveProperty("has_physical_limitations");
    expect(row).not.toHaveProperty("limitations_per_trainee");
  });
});

describe("formToColumns: step 2", () => {
  it("writes nothing sensitive when nothing happened", () => {
    const row = formToColumns(twoTrainees());
    expect(row.has_injuries).toBe(false);
    expect(row.injuries_per_trainee).toEqual({});
    expect(row.has_discipline_issues).toBe(false);
    expect(row.has_poor_mental_state).toBe(false);
    expect(row.has_parent_seeking_staff).toBe(false);
    expect(row.parent_seeking_details).toBeNull();
  });

  it("writes each chosen kind for its trainees, the text on each", () => {
    const row = formToColumns({
      ...twoTrainees(),
      has_exceptions: true,
      exception_kinds: ["injury", "parents"],
      exceptions: {
        ...emptyShiftReport("2026-12-03").exceptions,
        injury: { traineeIds: [A], text: " כאב בברך " },
        discipline: { traineeIds: [B], text: "לא נבחר" },
        parents: { traineeIds: [], text: "אבא חיפש את המאמן" },
      },
    });
    expect(row.has_injuries).toBe(true);
    expect(row.injuries_trainee_ids).toEqual([A]);
    expect(row.injuries_per_trainee).toEqual({ [A]: { details: "כאב בברך" } });
    expect(row.injuries_details).toBeNull();
    expect(row.has_discipline_issues).toBe(false);
    expect(row.discipline_trainee_ids).toEqual([]);
    expect(row.has_parent_seeking_staff).toBe(true);
    expect(row.parent_seeking_details).toBe("אבא חיפש את המאמן");
  });

  it("writes nothing from the kinds when the answer is no", () => {
    const row = formToColumns({
      ...twoTrainees(),
      has_exceptions: false,
      exception_kinds: ["injury"],
      exceptions: { ...emptyShiftReport("2026-12-03").exceptions, injury: { traineeIds: [A], text: "x" } },
    });
    expect(row.has_injuries).toBe(false);
  });

  it("writes one facility answer to both facility questions", () => {
    expect(formToColumns(form({ facility_ok: true }))).toMatchObject({
      facility_left_clean: true,
      facility_cleaned_scheduled: true,
      facility_not_clean_reason: null,
      facility_not_cleaned_reason: null,
    });
    expect(formToColumns(form({ facility_ok: false, facility_problem: " לא ניקיתי ביום ד׳ " }))).toMatchObject({
      facility_left_clean: false,
      facility_cleaned_scheduled: false,
      facility_not_clean_reason: "לא ניקיתי ביום ד׳",
      facility_not_cleaned_reason: "לא ניקיתי ביום ד׳",
    });
  });

  it("writes the coach's notes trimmed, or null", () => {
    expect(formToColumns(form({ trainer_notes: "  " })).trainer_notes).toBeNull();
    expect(formToColumns(form({ trainer_notes: " הערה " })).trainer_notes).toBe("הערה");
  });
});

describe("columnsToForm", () => {
  it("reads back what formToColumns wrote", () => {
    const original: ShiftReportFormData = {
      ...twoTrainees(),
      cards: {
        ...twoTrainees().cards,
        [A]: { ...emptyCard(), topics: ["כוח מתפרץ"], text: "ניתורים" },
      },
      has_exceptions: true,
      exception_kinds: ["injury", "parents"],
      exceptions: {
        ...emptyShiftReport("2026-12-03").exceptions,
        injury: { traineeIds: [A], text: "כאב בברך" },
        parents: { traineeIds: [], text: "אבא חיפש" },
      },
      facility_ok: false,
      facility_problem: "שכחתי לנקות",
      trainer_notes: "הערה",
    };
    const row = formToColumns(original) as unknown as ShiftReportColumns;
    expect(columnsToForm(row)).toEqual(original);
  });

  it("reads an old report: every named trainee is picked, the old text kept", () => {
    const row = {
      report_date: "2026-12-02",
      worked_on_per_trainee: { [A]: { details: "עבודה", categories: ["ניתור"] } },
      worked_on_trainee_ids: [A],
      achievements_per_trainee: { [C]: { details: "הישג", categories: ["כדרור"] } },
      achievements_trainee_ids: [C],
      injuries_per_trainee: {},
      injuries_trainee_ids: [B],
      injuries_details: "נקע",
      has_injuries: true,
      has_parent_seeking_staff: false,
      has_parent_complaints: true,
      parent_complaints_details: "שאלו על המחיר",
      facility_left_clean: true,
      facility_cleaned_scheduled: false,
      facility_not_cleaned_reason: "חופש",
    } as unknown as ShiftReportColumns;
    const read = columnsToForm(row);
    expect(read.trainee_ids).toEqual([A, C, B]);
    expect(read.cards[A]).toEqual({ ...emptyCard(), topics: ["ניתור"], text: "עבודה" });
    expect(read.cards[C]?.improved).toBe(true);
    expect(read.has_exceptions).toBe(true);
    expect(read.exception_kinds).toEqual(["injury"]);
    expect(read.exceptions.injury).toEqual({ traineeIds: [B], text: "נקע" });
    expect(read.facility_ok).toBe(false);
    expect(read.facility_problem).toBe("חופש");
    expect(read.star_ids).toEqual([]);
  });

  it("drops a topic that is no longer on the list", () => {
    const row = {
      report_date: "2026-12-02",
      worked_on_per_trainee: { [A]: { details: "", categories: ["נושא ישן", "ניתור"] } },
    } as unknown as ShiftReportColumns;
    expect(columnsToForm(row).cards[A]?.topics).toEqual(["ניתור"]);
  });
});

describe("re-saving an old per-trainee exception", () => {
  const stored = {
    report_date: "2026-12-02",
    worked_on_per_trainee: { [A]: { details: "", categories: [] }, [B]: { details: "", categories: [] } },
    worked_on_trainee_ids: [A, B],
    injuries_per_trainee: { [A]: { details: "כאב בברך" }, [B]: { details: "נקע ביד" } },
    injuries_trainee_ids: [A, B],
    has_injuries: true,
  } as unknown as ShiftReportColumns;

  it("keeps each trainee's own text while the shown text is left as it was", () => {
    const row = formToColumns(columnsToForm(stored), { injuries_per_trainee: stored.injuries_per_trainee });
    expect(row.injuries_per_trainee).toEqual({ [A]: { details: "כאב בברך" }, [B]: { details: "נקע ביד" } });
  });

  it("writes the edited text for everyone named once it is changed", () => {
    const read = columnsToForm(stored);
    const edited = { ...read, exceptions: { ...read.exceptions, injury: { ...read.exceptions.injury, text: "שניהם נפגעו" } } };
    const row = formToColumns(edited, { injuries_per_trainee: stored.injuries_per_trainee });
    expect(row.injuries_per_trainee).toEqual({ [A]: { details: "שניהם נפגעו" }, [B]: { details: "שניהם נפגעו" } });
  });
});

