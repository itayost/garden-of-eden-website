import {
  COMPARE_SECTIONS,
  shownValue,
  type CompareSection,
} from "@/features/player-assessments/lib/compare-sections";
import type { PlayerAssessment } from "@/types/assessment";

/** The tests with a value in either assessment, and how many have none in both. */
export function measuredSections(
  latest: PlayerAssessment,
  previous: PlayerAssessment | null,
): { sections: CompareSection[]; hidden: number } {
  const measured = (field: CompareSection["rows"][number]["field"]) =>
    shownValue(latest, field) !== null || (previous !== null && shownValue(previous, field) !== null);
  const sections = COMPARE_SECTIONS.map((section) => ({
    ...section,
    rows: section.rows.filter((row) => measured(row.field)),
  }));
  const count = (list: readonly CompareSection[]) => list.reduce((sum, section) => sum + section.rows.length, 0);
  return { sections: sections.filter((section) => section.rows.length > 0), hidden: count(COMPARE_SECTIONS) - count(sections) };
}
