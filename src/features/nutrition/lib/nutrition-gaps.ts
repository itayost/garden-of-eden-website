import { matchesPositionFilter } from "@/lib/admin/position-filter";

/** What the staff list knows about one trainee's nutrition. */
export interface NutritionRow {
  id: string;
  full_name: string | null;
  position: string | null;
  workoutMenu: boolean;
  restMenu: boolean;
  recommendations: boolean;
}

export const NUTRITION_GAPS = ["all", "menu", "recommendations", "complete"] as const;
export type NutritionGap = (typeof NUTRITION_GAPS)[number];

export const NUTRITION_GAP_LABELS: Record<NutritionGap, string> = {
  all: "הכל",
  menu: "בלי תפריט",
  recommendations: "בלי המלצות",
  complete: "הכל קיים",
};

const hasBothMenus = (row: NutritionRow) => row.workoutMenu && row.restMenu;

/** "בלי תפריט" is anyone missing at least one of the two menus. */
export function matchesGap(row: NutritionRow, gap: NutritionGap): boolean {
  switch (gap) {
    case "all":
      return true;
    case "menu":
      return !hasBothMenus(row);
    case "recommendations":
      return !row.recommendations;
    case "complete":
      return hasBothMenus(row) && row.recommendations;
  }
}

/** What is still missing, in words, for the phone's row. */
export function missingNutrition(row: NutritionRow): string {
  const missing = [
    !row.workoutMenu && "תפריט יום אימון",
    !row.restMenu && "תפריט יום מנוחה",
    !row.recommendations && "המלצות",
  ].filter(Boolean);
  if (missing.length === 0) return "הכל קיים";
  return missing.length === 3 ? "עוד אין כלום" : `חסר: ${missing.join(", ")}`;
}

/** The rows of the search and position, before the gap filter, so its counts describe them. */
export function narrowRows(rows: readonly NutritionRow[], search: string, position: string): NutritionRow[] {
  const wanted = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (wanted === "" || (row.full_name ?? "").toLowerCase().includes(wanted)) &&
      matchesPositionFilter(row.position, position),
  );
}
