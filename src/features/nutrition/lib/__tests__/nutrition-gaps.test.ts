import { describe, expect, it } from "vitest";
import { matchesGap, missingNutrition, narrowRows, type NutritionRow } from "../nutrition-gaps";

const row = (o: Partial<NutritionRow> = {}): NutritionRow => ({
  id: "1",
  full_name: "עומר לוי",
  position: "ST",
  workoutMenu: true,
  restMenu: true,
  recommendations: true,
  ...o,
});

describe("matchesGap", () => {
  it("counts a trainee with one menu as missing a menu", () => {
    expect(matchesGap(row({ restMenu: false }), "menu")).toBe(true);
    expect(matchesGap(row(), "menu")).toBe(false);
  });

  it("is complete only with both menus and the recommendations", () => {
    expect(matchesGap(row(), "complete")).toBe(true);
    expect(matchesGap(row({ recommendations: false }), "complete")).toBe(false);
    expect(matchesGap(row({ recommendations: false }), "recommendations")).toBe(true);
    expect(matchesGap(row({ workoutMenu: false }), "all")).toBe(true);
  });
});

describe("missingNutrition", () => {
  it("names what is missing", () => {
    expect(missingNutrition(row())).toBe("הכל קיים");
    expect(missingNutrition(row({ restMenu: false, recommendations: false }))).toBe("חסר: תפריט יום מנוחה, המלצות");
    expect(missingNutrition(row({ workoutMenu: false, restMenu: false, recommendations: false }))).toBe("עוד אין כלום");
  });
});

describe("narrowRows", () => {
  it("searches the name and the position", () => {
    const rows = [row(), row({ id: "2", full_name: null, position: null })];
    expect(narrowRows(rows, "לוי", "all").map((r) => r.id)).toEqual(["1"]);
    expect(narrowRows(rows, "", "none").map((r) => r.id)).toEqual(["2"]);
  });
});
