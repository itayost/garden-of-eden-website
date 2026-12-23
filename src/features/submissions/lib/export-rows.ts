import Papa from "papaparse";
import { formatDateShort } from "@/lib/utils/date";
import type { TrainerShiftReport } from "@/types/database";
import type { FormKind, FormRows } from "./kinds";
import { choiceLabel } from "./labels";

type CsvRow = Record<string, string | number>;

const day = (value: string | null) => (value ? formatDateShort(value) : "");
const maybe = (value: boolean | null) => (value === null ? "" : value ? "כן" : "לא");

const ROWS: { [K in FormKind]: (s: FormRows[K]) => CsvRow } = {
  "pre-workout": (s) => ({
    "שם מלא": s.full_name,
    "גיל": s.age ?? "",
    "שעות שינה": s.sleep_hours ?? "",
    "תזונה": choiceLabel("nutritionStatus", s.nutrition_status) ?? "",
    "פציעה אחרונה": s.recent_injury ?? "",
    "אימון קבוצתי": s.group_training ?? "",
    "צבע שתן": s.urine_color ?? "",
    "משחק אחרון": s.last_game ?? "",
    "תחומי שיפור": s.improvements_desired ?? "",
    "משחק הבא": s.next_match ?? "",
    "תאריך הגשה": day(s.submitted_at),
  }),
  "post-workout": (s) => ({
    "שם מלא": s.full_name,
    "מאמן": s.trainer?.full_name ?? "",
    "קושי (1-10)": s.difficulty_level ?? "",
    "שביעות רצון (1-10)": s.satisfaction_level ?? "",
    "דקות אימון": s.duration_minutes ?? "",
    "הערות": s.comments ?? "",
    "תאריך אימון": day(s.training_date),
    "תאריך הגשה": day(s.submitted_at),
  }),
  nutrition: (s) => ({
    "שם מלא": s.profile?.full_name ?? "",
    "משקל": s.weight ?? "",
    "גובה": s.height ?? "",
    "אלרגיות": s.allergies ? "יש" : "אין",
    "פירוט אלרגיות": s.allergies_details ?? "",
    "מחלות כרוניות": s.chronic_conditions ? "יש" : "אין",
    "פירוט מחלות": s.conditions_details ?? "",
    "תרופות": s.medications ?? "",
    "שנות ספורט תחרותי": s.years_competitive ?? "",
    "ייעוץ תזונתי קודם": s.previous_counseling ? "כן" : "לא",
    "פרטי ייעוץ": s.counseling_details ?? "",
    "תאריך הגשה": day(s.submitted_at),
  }),
  mental: (s) => ({
    "שם מלא": s.full_name,
    "מסקנה מהאימון": s.last_session_conclusion ?? "",
    "חידוש מנטלי": s.mental_insight ?? "",
    "כלי להמשך": s.tool_to_take ?? "",
    "רוצה עוד זום": maybe(s.wants_more_zoom),
    "הרגשה בזום": s.zoom_feeling ?? "",
    "1-על-1 עם עומר": maybe(s.wants_one_on_one),
    "תאריך הגשה": day(s.submitted_at),
  }),
};

/** The forms as spreadsheet rows, with Hebrew column names. */
export function formCsvRows<K extends FormKind>(kind: K, forms: readonly FormRows[K][]): CsvRow[] {
  return forms.map((form) => ROWS[kind](form));
}

type PerTraineeJsonb = Record<string, { details?: string; categories?: string[] }> | null;

/** The shift reports as spreadsheet rows; `names` holds the trainees' names by id. */
export function reportCsvRows(
  reports: readonly TrainerShiftReport[],
  names: Readonly<Record<string, string>>,
): CsvRow[] {
  const yesNo = (value: boolean) => (value ? "כן" : "לא");
  const resolveNames = (ids: string[] | null | undefined) => {
    if (!ids || ids.length === 0) return "";
    return ids.map((id) => names[id] || id.slice(0, 8)).join(", ");
  };

  const formatPerTrainee = (
    perTrainee: Record<string, { details?: string; categories?: string[] }> | null,
  ): string => {
    if (!perTrainee || Object.keys(perTrainee).length === 0) return "";
    return Object.entries(perTrainee)
      .map(([tid, entry]) => {
        const name = names[tid] || tid.slice(0, 8);
        const cats =
          entry.categories && entry.categories.length > 0
            ? `[${entry.categories.join(", ")}]`
            : "";
        const details = entry.details || "";
        const parts = [cats, details].filter(Boolean).join(" - ");
        return parts ? `${name}: ${parts}` : name;
      })
      .join("; ");
  };

  return reports.map((s) => {
    const newTraineesPerTraineeText = formatPerTrainee(s.new_trainees_per_trainee as PerTraineeJsonb);
    const disciplinePerTraineeText = formatPerTrainee(s.discipline_per_trainee as PerTraineeJsonb);
    const injuriesPerTraineeText = formatPerTrainee(s.injuries_per_trainee as PerTraineeJsonb);
    const limitationsPerTraineeText = formatPerTrainee(s.limitations_per_trainee as PerTraineeJsonb);
    const workedOnPerTraineeText = formatPerTrainee(s.worked_on_per_trainee as PerTraineeJsonb);
    const achievementsPerTraineeText = formatPerTrainee(s.achievements_per_trainee as PerTraineeJsonb);
    const mentalStatePerTraineeText = formatPerTrainee(s.mental_state_per_trainee as PerTraineeJsonb);
    const videoFeedbackPerTraineeText = formatPerTrainee(s.video_feedback_per_trainee as PerTraineeJsonb);
    const praisePerTraineeText = formatPerTrainee(s.praise_per_trainee as PerTraineeJsonb);

    return {
      "מאמן": s.trainer_name,
      "תאריך דוח": day(s.report_date),
      "מתאמנים חדשים": yesNo(s.trained_new_trainees),
      "שמות - מתאמנים חדשים": resolveNames(s.new_trainees_ids),
      "פרטי מתאמנים חדשים": s.new_trainees_details ?? "",
      "מתאמנים חדשים לפי מתאמן": newTraineesPerTraineeText,
      "בעיות משמעת": yesNo(s.has_discipline_issues),
      "שמות - משמעת": resolveNames(s.discipline_trainee_ids),
      "פרטי משמעת": s.discipline_details ?? "",
      "משמעת לפי מתאמן": disciplinePerTraineeText,
      "פציעות": yesNo(s.has_injuries),
      "שמות - פציעות": resolveNames(s.injuries_trainee_ids),
      "פרטי פציעות": s.injuries_details ?? "",
      "פציעות לפי מתאמן": injuriesPerTraineeText,
      "מגבלות פיזיות": yesNo(s.has_physical_limitations),
      "שמות - מגבלות": resolveNames(s.limitations_trainee_ids),
      "פרטי מגבלות": s.limitations_details ?? "",
      "מגבלות לפי מתאמן": limitationsPerTraineeText,
      "עבודה ממוקדת": yesNo(s.has_worked_on_focus),
      "שמות - עבודה ממוקדת": resolveNames(s.worked_on_trainee_ids),
      "פרטי עבודה ממוקדת": s.worked_on_details ?? "",
      "עבודה ממוקדת לפי מתאמן": workedOnPerTraineeText,
      "הישגים": yesNo(s.has_achievements),
      "שמות - הישגים": resolveNames(s.achievements_trainee_ids),
      "פרטי הישגים": s.achievements_details ?? "",
      "פרטי הישגים לפי מתאמן": achievementsPerTraineeText,
      "מצב נפשי ירוד": yesNo(s.has_poor_mental_state),
      "שמות - מצב נפשי": resolveNames(s.mental_state_trainee_ids),
      "פרטי מצב נפשי": s.mental_state_details ?? "",
      "מצב נפשי לפי מתאמן": mentalStatePerTraineeText,
      "פידבק וידאו להורים": yesNo(s.has_video_feedback),
      "שמות - פידבק וידאו": resolveNames(s.video_feedback_trainee_ids),
      "פידבק וידאו לפי מתאמן": videoFeedbackPerTraineeText,
      "פרגון": yesNo(s.has_praise),
      "שמות - פרגון": resolveNames(s.praise_trainee_ids),
      "פרגון לפי מתאמן": praisePerTraineeText,
      "כוכבי אימון": resolveNames(s.training_star_ids),
      "הורים או מבקרים": yesNo(s.has_parent_seeking_staff),
      "פרטי הורים או מבקרים": s.parent_seeking_details ?? "",
      "מבקרים חיצוניים": yesNo(s.has_external_visitors),
      "פרטי מבקרים": s.external_visitors_details ?? "",
      "תלונות הורים": yesNo(s.has_parent_complaints),
      "פרטי תלונות הורים": s.parent_complaints_details ?? "",
      "מתקן נקי": yesNo(s.facility_left_clean),
      "סיבת אי-ניקיון": s.facility_not_clean_reason ?? "",
      "ניקיון נעשה": yesNo(s.facility_cleaned_scheduled),
      "סיבת אי-ניקיון מתוזמן": s.facility_not_cleaned_reason ?? "",
      "הערות המאמן": s.trainer_notes ?? "",
      "תאריך הגשה": day(s.submitted_at),
    };
  });
}

/**
 * The file's text: a byte order mark so Excel reads the Hebrew, and a typed
 * answer that starts like a formula is kept as text.
 */
export function csvText(rows: readonly CsvRow[]): string {
  return `\uFEFF${Papa.unparse([...rows], { escapeFormulae: true })}`;
}
