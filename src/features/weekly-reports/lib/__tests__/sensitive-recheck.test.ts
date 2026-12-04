import { describe, expect, test } from "vitest";
import { buildFactSheet } from "../fact-sheet/build";
import { emptyWeek, ME, OTHER, shiftReport } from "../fact-sheet/__tests__/fixtures";
import { newSensitiveHolds, sensitiveHoldsNow } from "../sensitive-recheck";

const injury = shiftReport({ report_date: "2026-11-19", injuries_trainee_ids: [ME], injuries_details: "PLANTED-INJURY" });
const discipline = shiftReport({ report_date: "2026-11-19", discipline_trainee_ids: [ME], discipline_details: "x" });

describe("sensitiveHoldsNow", () => {
  test("injury and discipline entries naming the Trainee both hold", () => {
    const holds = sensitiveHoldsNow([injury, discipline], ME);
    expect(holds).toHaveLength(2);
    expect(holds.every((hold) => hold.code === "sensitive")).toBe(true);
    expect(JSON.stringify(holds)).not.toContain("PLANTED-INJURY");
  });

  test("an entry about another child does not", () => {
    expect(sensitiveHoldsNow([injury], OTHER)).toEqual([]);
  });

  test("it gives the same texts the Fact sheet build gave", () => {
    const built = buildFactSheet(emptyWeek({ shiftReports: [injury] })).holds.filter(
      (hold) => hold.code === "sensitive",
    );
    expect(sensitiveHoldsNow([injury], ME)).toEqual(built);
  });
});

describe("newSensitiveHolds", () => {
  test("nothing new when the report already holds them", () => {
    const now = sensitiveHoldsNow([injury], ME);
    expect(newSensitiveHolds(now, now)).toEqual([]);
  });

  test("an entry filed after the report was written is new", () => {
    const atWriting = sensitiveHoldsNow([], ME);
    const now = sensitiveHoldsNow([injury], ME);
    expect(newSensitiveHolds(atWriting, now)).toEqual(now);
  });

  test("text problems and manual holds never count as the sensitive ones a person saw", () => {
    const now = sensitiveHoldsNow([injury], ME);
    const stored = [{ code: "manual" as const, text: now[0].text }];
    expect(newSensitiveHolds(stored, now)).toEqual(now);
  });

  test("a hold found twice is returned once", () => {
    const now = sensitiveHoldsNow([injury], ME);
    expect(newSensitiveHolds([], [...now, ...now])).toEqual(now);
  });
});
