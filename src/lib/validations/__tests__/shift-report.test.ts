import { describe, it, expect } from "vitest";
import {
  ACHIEVEMENT_CATEGORIES,
  TOP_WORK_TOPICS,
  WORK_TOPICS,
  emptyCard,
  emptyShiftReport,
  shiftReportSchema,
} from "../shift-report";

const NEW_WORK_TOPICS = [
  "סיומות לשער",
  "סריקות",
  "דיוק במסירה לשער קטן",
  "השתחררות מלחץ",
  "עבודה כנגד גומיית התנגדות",
] as const;

const TRAINEE_ID = "7f0c6a1e-2b4d-4c8e-9a51-3d2f6b8e0c14";

describe("WORK_TOPICS", () => {
  it("keeps every existing topic, in order, then adds the five new ones", () => {
    expect(WORK_TOPICS).toEqual([...ACHIEVEMENT_CATEGORIES, ...NEW_WORK_TOPICS]);
  });

  it("puts eight known topics up front, each once", () => {
    expect(TOP_WORK_TOPICS).toHaveLength(8);
    expect(new Set(TOP_WORK_TOPICS).size).toBe(8);
  });
});

describe("shiftReportSchema", () => {
  it("starts with the facility box unticked, for the coach to tick", () => {
    expect(emptyShiftReport("2026-12-03").facility_ok).toBe(false);
  });

  it("accepts an empty report", () => {
    expect(shiftReportSchema.safeParse(emptyShiftReport("2026-12-03")).success).toBe(true);
  });

  it("accepts a card with any work topic", () => {
    const report = {
      ...emptyShiftReport("2026-12-03"),
      trainee_ids: [TRAINEE_ID],
      cards: { [TRAINEE_ID]: { ...emptyCard(), topics: [...WORK_TOPICS] } },
    };
    expect(shiftReportSchema.safeParse(report).success).toBe(true);
  });

  it("refuses a topic outside the list", () => {
    const report = {
      ...emptyShiftReport("2026-12-03"),
      cards: { [TRAINEE_ID]: { ...emptyCard(), topics: ["נושא שלא קיים"] } },
    };
    expect(shiftReportSchema.safeParse(report).success).toBe(false);
  });

  it("refuses a third Training star", () => {
    const report = { ...emptyShiftReport("2026-12-03"), star_ids: ["a", "b", "c"] };
    expect(shiftReportSchema.safeParse(report).success).toBe(false);
  });

  it("refuses notes past 2000 characters", () => {
    const report = { ...emptyShiftReport("2026-12-03"), trainer_notes: "א".repeat(2001) };
    expect(shiftReportSchema.safeParse(report).success).toBe(false);
  });
});
