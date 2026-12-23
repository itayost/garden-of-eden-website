import { describe, expect, test } from "vitest";
import {
  afterSave,
  drillsToSave,
  emptyAge,
  emptyDrill,
  parameterPayload,
  removeDrill,
  restoreDrill,
  sectionCount,
  sectionGap,
  type AgeRow,
  type DrillRow,
  type ParameterValues,
} from "../parameter-form";

const A = "00000000-0000-4000-8000-000000000001";
const B = "00000000-0000-4000-8000-000000000002";

const drill = (over: Partial<DrillRow> = {}): DrillRow => ({ ...emptyDrill(over.key ?? over.id ?? "new"), name_he: "דחיפה", ...over });
const age = (over: Partial<AgeRow> = {}): AgeRow => ({
  key: "a", age_group: "U10-12", what_he: "", metric_value_he: "", recovery_he: "", ...over,
});
const values = (over: Partial<ParameterValues> = {}): ParameterValues => ({
  name_he: "אחד על אחד",
  number: "1",
  subtitle_he: "",
  age_metric_label: "",
  report_text_he: "טקסט",
  report_highlight_he: "",
  verbal_text_he: "הסבר",
  verbal_tip_he: "",
  isAllPositions: true,
  positions: [],
  drills: [drill({ id: A })],
  ages: [age()],
  ...over,
});

describe("removing a drill", () => {
  test("a stored one stays, marked, and can be taken back", () => {
    const rows = [drill({ id: A }), drill({ id: B })];
    const removed = removeDrill(rows, A);
    expect(removed.map((row) => row.removed)).toEqual([true, false]);
    expect(drillsToSave(removed).map((row) => row.id)).toEqual([B]);
    expect(restoreDrill(removed, A)).toEqual(rows);
  });
  test("one never saved is gone at once", () => {
    expect(removeDrill([drill({ key: "n1" })], "n1")).toEqual([]);
  });
});

describe("what a section is missing", () => {
  test("nothing on a full parameter", () => {
    for (const section of ["identity", "drills", "ages", "parents", "verbal"] as const) {
      expect(sectionGap(values(), section)).toBeNull();
    }
  });
  test("each gap in words", () => {
    const empty = values({ isAllPositions: false, drills: [drill({ id: A, removed: true })], ages: [], report_text_he: " ", verbal_text_he: "" });
    expect(sectionGap(empty, "identity")).toBe("לא נבחרו עמדות");
    expect(sectionGap(empty, "drills")).toBe("אין תרגילים");
    expect(sectionGap(empty, "ages")).toBe("אין קבוצות גיל");
    expect(sectionGap(empty, "parents")).toBe("חסר טקסט לדוח");
    expect(sectionGap(empty, "verbal")).toBe("חסר הסבר לשחקן");
  });
  test("counts leave out what the save deletes", () => {
    expect(sectionCount(values({ drills: [drill({ id: A }), drill({ id: B, removed: true })] }), "drills")).toBe(1);
    expect(sectionCount(values(), "parents")).toBeNull();
  });
});

describe("parameterPayload", () => {
  test("a stored U15+ row is saved as it is", () => {
    const result = parameterPayload(values({ ages: [age({ age_group: "U15+" })] }));
    expect("payload" in result && result.payload.ages[0].age_group).toBe("U15+");
  });
  test("a blank row is dropped, a nameless one is refused with its row", () => {
    const blank = parameterPayload(values({ drills: [drill({ id: A }), emptyDrill("n1")] }));
    expect("payload" in blank && blank.payload.drills).toHaveLength(1);
    const nameless = parameterPayload(values({ drills: [drill({ key: "n2", name_he: "", how_he: "כך" })] }));
    expect("problem" in nameless && nameless.problem).toMatchObject({ section: "drills", rowKey: "n2" });
  });
  test("a field in a later section is refused before anything is sent", () => {
    const long = parameterPayload(values({ ages: [age({ what_he: "א".repeat(501) })] }));
    expect("problem" in long && long.problem.section).toBe("ages");
    const report = parameterPayload(values({ report_text_he: "א".repeat(2001) }));
    expect("problem" in report && report.problem.section).toBe("parents");
    expect("problem" in parameterPayload(values({ name_he: " " }))).toBe(true);
    expect("problem" in parameterPayload(values({ number: "1.5" }))).toBe(true);
  });
});

describe("rows", () => {
  test("a new age row takes the first group nobody has", () => {
    expect(emptyAge("k", [age(), age({ age_group: "U15-16" })]).age_group).toBe("U13-14");
  });
  test("after a save new drills carry their ids, in order", () => {
    const saved = afterSave(values({ drills: [drill({ id: A }), emptyDrill("x"), drill({ key: "n1" })] }), [A, B]);
    expect(saved.drills.map((row) => row.id)).toEqual([A, B]);
  });
});
