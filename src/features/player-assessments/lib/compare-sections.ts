import {
  BODY_STRUCTURE_OPTIONS,
  COORDINATION_OPTIONS,
  LEG_POWER_OPTIONS,
  type PlayerAssessment,
} from "@/types/assessment";

type MeasureField = Exclude<
  keyof PlayerAssessment,
  "id" | "user_id" | "assessment_date" | "assessed_by" | "created_at" | "notes"
>;

export interface CompareRow {
  field: MeasureField;
  /** Short, since the section above already says what kind of test it is. */
  label: string;
  unit?: string;
}

export interface CompareSection {
  title: string;
  rows: readonly CompareRow[];
}

const SECONDS = "שנ׳";
const CM = 'ס"מ';
const POWER = "יח׳";

/** Every measured or judged part of an assessment, in the order the staff read them. */
export const COMPARE_SECTIONS: readonly CompareSection[] = [
  {
    title: "ספרינט",
    rows: [
      { field: "sprint_5m", label: "5 מטר", unit: SECONDS },
      { field: "sprint_10m", label: "10 מטר", unit: SECONDS },
      { field: "sprint_20m", label: "20 מטר", unit: SECONDS },
    ],
  },
  {
    title: "כדרור",
    rows: [
      { field: "shuffle_10m", label: "צעדי רדיפה 10 מטר", unit: SECONDS },
      { field: "sprint_10m_h", label: "ספרינט צורת ח", unit: SECONDS },
      { field: "sprint_10m_h_ball", label: "ספרינט צורת ח עם כדור", unit: SECONDS },
      { field: "envelope", label: "מעטפה", unit: SECONDS },
      { field: "envelope_ball", label: "מעטפה עם כדור", unit: SECONDS },
    ],
  },
  {
    title: "ניתור",
    rows: [
      { field: "jump_2leg_distance", label: "למרחק, 2 רגליים", unit: CM },
      { field: "jump_right_leg", label: "למרחק, רגל ימין", unit: CM },
      { field: "jump_left_leg", label: "למרחק, רגל שמאל", unit: CM },
      { field: "jump_2leg_height", label: "לגובה, 2 רגליים", unit: CM },
    ],
  },
  {
    title: "כוח בעיטה",
    rows: [
      { field: "kick_power_right_foot", label: "רגל ימין", unit: POWER },
      { field: "kick_power_left_foot", label: "רגל שמאל", unit: POWER },
      { field: "kick_power_machine_pct", label: "אחוזים במכשיר", unit: "%" },
    ],
  },
  {
    title: "זריזות וגמישות",
    rows: [
      { field: "blaze_spot_time", label: "בלייז ספוט", unit: "פגיעות" },
      { field: "flexibility_ankle", label: "גמישות קרסול", unit: CM },
      { field: "flexibility_knee", label: "גמישות ברך", unit: CM },
      { field: "flexibility_hip", label: "גמישות אגן", unit: CM },
    ],
  },
  {
    title: "הערכות",
    rows: [
      { field: "coordination", label: "קואורדינציה" },
      { field: "leg_power_technique", label: "טכניקת כוח רגליים" },
      { field: "body_structure", label: "מבנה גוף" },
    ],
  },
];

const JUDGED_LABELS: Partial<Record<MeasureField, readonly { value: string; label: string }[]>> = {
  coordination: COORDINATION_OPTIONS,
  leg_power_technique: LEG_POWER_OPTIONS,
  body_structure: BODY_STRUCTURE_OPTIONS,
};

/** A value as the table shows it; null where the test was not done. */
export function shownValue(assessment: PlayerAssessment, field: MeasureField): string | null {
  const value = assessment[field];
  if (value === null || value === undefined || value === "") return null;
  return JUDGED_LABELS[field]?.find((option) => option.value === value)?.label ?? String(value);
}

/** A measured value, for the change against another assessment; null for a judged one. */
export function measuredValue(assessment: PlayerAssessment, field: MeasureField): number | null {
  const value = assessment[field];
  return typeof value === "number" ? value : null;
}

export interface WrittenNote {
  label: string;
  text: string;
}

const NOTE_FIELDS = [
  ["concentration_notes", "ריכוז"],
  ["decision_making_notes", "קבלת החלטות"],
  ["work_ethic_notes", "מוסר עבודה"],
  ["recovery_notes", "התאוששות"],
  ["nutrition_notes", "תזונה"],
  ["notes", "הערות כלליות"],
] as const;

/** What the coach wrote in an assessment, only the fields with words in them. */
export function writtenNotes(assessment: PlayerAssessment): WrittenNote[] {
  return NOTE_FIELDS.flatMap(([field, label]) => {
    const text = assessment[field]?.trim();
    return text ? [{ label, text }] : [];
  });
}
