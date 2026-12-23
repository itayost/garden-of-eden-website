import type { AssessmentMonthStatus, AssessmentSectionKey, SectionCompleteness } from "@/types/assessment";

/** The sections as the lists and the form name them, without "מבדקי". */
export const SECTION_SHORT_NAMES: Record<AssessmentSectionKey, string> = {
  sprints: "ספרינט",
  dribbling: "כדרור",
  jumps: "ניתור",
  agility: "זריזות וגמישות",
  categorical: "הערכות",
  power: "כוח בעיטה",
  mental: "מנטלי",
};

/** A measured section is done when every test is in; one mental note is enough. */
export function isSectionDone(section: SectionCompleteness): boolean {
  if (section.key === "mental") return section.completed > 0;
  return section.completed === section.total;
}

/** What a partial assessment lacks, in words: "כוח בעיטה, מנטלי" or "כדרור 3 מתוך 5". */
export function missingText(sections: readonly SectionCompleteness[]): string {
  return sections
    .filter((section) => !isSectionDone(section))
    .map((section) => {
      const name = SECTION_SHORT_NAMES[section.key];
      return section.completed === 0 ? name : `${name} ${section.completed} מתוך ${section.total}`;
    })
    .join(", ");
}

const STATUS_ORDER: Record<AssessmentMonthStatus, number> = { partial: 0, none: 1, full: 2 };

/** Who still needs something this month first: a started assessment, then none, then done. */
export function byWhatIsLeft<T extends { id: string }>(
  rows: readonly T[],
  statusOf: Readonly<Record<string, AssessmentMonthStatus>>,
): T[] {
  // The sort is stable, so the order inside a status (by name) stays.
  return [...rows].sort((a, b) => STATUS_ORDER[statusOf[a.id]] - STATUS_ORDER[statusOf[b.id]]);
}
