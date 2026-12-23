/** What each stored choice of the trainee forms means. */
const CHOICES = {
  groupTraining: { before: "כן, לפני האימון", after: "כן, אחרי האימון", no: "לא" },
  urineColor: { clear: "שקוף", light_yellow: "צהוב בהיר", dark_yellow: "צהוב כהה", unknown: "לא יודע" },
  nutritionStatus: {
    full_energy: "מלא אנרגיה",
    insufficient: "לא מספיק, ישלים אחרי האימון",
    no_energy: "אין אנרגיה, מעדיף אימון קל",
  },
  sleepHours: { "4-6": "4 עד 6 שעות", "6-8": "6 עד 8 שעות", "8-11": "8 עד 11 שעות" },
  nextMatch: { this_weekend: "הסוף שבוע הזה", next_weekend: "הסוף שבוע הבא", midweek: "באמצע השבוע" },
  yearsCompetitive: { first_year: "שנה ראשונה", up_to_3: "עד 3 שנים", up_to_6: "עד 6 שנים", "7_plus": "7 שנים ומעלה" },
  medications: { no: "לא", yes: "כן", occasionally: "מדי פעם" },
} as const satisfies Record<string, Record<string, string>>;

/** The choice in words, the stored text itself when it is not a known one, null when empty. */
export function choiceLabel(field: keyof typeof CHOICES, value: string | null | undefined): string | null {
  if (!value) return null;
  return (CHOICES[field] as Record<string, string>)[value] ?? value;
}
