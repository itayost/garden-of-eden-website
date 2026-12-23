import { describe, expect, it } from "vitest";
import { valueChange } from "../value-change";

describe("valueChange", () => {
  it("speaks of speed for a timed test, where less is better", () => {
    expect(valueChange("sprint_5m", 1.15, 1.12)).toEqual({ text: "מהיר ב-0.03", tone: "better" });
    expect(valueChange("sprint_20m", 3.35, 3.38)).toEqual({ text: "איטי ב-0.03", tone: "worse" });
  });

  it("speaks of more and less elsewhere", () => {
    expect(valueChange("jump_right_leg", 160, 168)).toEqual({ text: "יותר ב-8", tone: "better" });
    expect(valueChange("blaze_spot_time", 38, 35.5)).toEqual({ text: "פחות ב-2.5", tone: "worse" });
  });

  it("ignores float noise and says when nothing changed", () => {
    expect(valueChange("sprint_5m", 1.1, 1.1000000001)).toEqual({ text: "בלי שינוי", tone: "same" });
  });

  it("says nothing without both values", () => {
    expect(valueChange("sprint_5m", null, 1.1)).toBeNull();
    expect(valueChange("sprint_5m", 1.1, undefined)).toBeNull();
  });
});
