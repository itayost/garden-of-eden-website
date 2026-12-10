import { describe, expect, it } from "vitest";
import { WORKOUT_URL, weekReadyText } from "../week-ready";

describe("weekReadyText", () => {
  it("greets by first name and links the workout page", () => {
    const text = weekReadyText("נועם");
    expect(text.startsWith("היי נועם,")).toBe(true);
    expect(text.endsWith(WORKOUT_URL)).toBe(true);
  });
});
