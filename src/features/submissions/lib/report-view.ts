import type { TrainerShiftReport } from "@/types/database";
import { CATEGORY_COLUMNS, parsePerTrainee, type NoteCategoryType } from "@/lib/utils/trainee-notes";
import type { RowLine } from "./form-view";

/** One trainee's line, or a line about nobody in particular (`name` null). */
export interface ReportLine {
  traineeId: string | null;
  text: string | null;
}

export interface ReportSection {
  title: string;
  attention: boolean;
  lines: ReportLine[];
}

export interface ReportView {
  sections: ReportSection[];
  /** What the coach had nothing to say about, in one line. */
  quiet: string[];
  /** The facility was left clean and cleaned when it had to be. */
  facilityOk: boolean;
}

interface Topic {
  type: NoteCategoryType;
  title: string;
  flag: keyof TrainerShiftReport;
  attention?: boolean;
}

/** In the order staff need them: what may need care first. */
const TOPICS: readonly Topic[] = [
  { type: "injuries", title: "פציעות", flag: "has_injuries", attention: true },
  { type: "limitations", title: "מגבלות", flag: "has_physical_limitations", attention: true },
  { type: "discipline", title: "משמעת", flag: "has_discipline_issues", attention: true },
  { type: "mental_state", title: "מצב נפשי", flag: "has_poor_mental_state", attention: true },
  { type: "worked_on", title: "עבודה ממוקדת", flag: "has_worked_on_focus" },
  { type: "achievements", title: "הישגים", flag: "has_achievements" },
  { type: "new_trainee", title: "מתאמנים חדשים", flag: "trained_new_trainees" },
  { type: "praise", title: "פרגון", flag: "has_praise" },
  { type: "video_feedback", title: "וידאו להורה", flag: "has_video_feedback" },
];

const textOrNull = (text: string | null | undefined) => text?.trim() || null;

/** A topic's lines: one per trainee, then the shared text older reports kept. */
function topicLines(report: TrainerShiftReport, type: NoteCategoryType): ReportLine[] {
  const columns = CATEGORY_COLUMNS.find((column) => column.type === type)!;
  const entries = parsePerTrainee(report[columns.perTraineeKey]) ?? {};
  const listed = (report[columns.traineeIdsKey] as string[] | null) ?? [];
  const ids = [...new Set([...Object.keys(entries), ...listed])];
  const shared = textOrNull(report[columns.detailsKey] as string | null);
  return [
    ...ids.map((id) => ({
      traineeId: id,
      text:
        [entries[id]?.categories?.join(", "), textOrNull(entries[id]?.details)].filter(Boolean).join(". ") || null,
    })),
    ...(shared ? [{ traineeId: null, text: shared }] : []),
  ];
}

const one = (title: string, text: string | null, attention: boolean): ReportSection => ({
  title,
  attention,
  lines: [{ traineeId: null, text: textOrNull(text) }],
});

/** Only what was reported, and the names of the rest. */
export function reportView(report: TrainerShiftReport): ReportView {
  const topics = TOPICS.map((topic) => ({ ...topic, said: report[topic.flag] === true }));
  const people = [
    { title: "הורים או מבקרים", said: report.has_parent_seeking_staff, text: report.parent_seeking_details, attention: false },
    { title: "אנשים חיצוניים", said: report.has_external_visitors, text: report.external_visitors_details, attention: false },
    { title: "תלונות הורים", said: report.has_parent_complaints, text: report.parent_complaints_details, attention: true },
  ];
  const facilityOk = report.facility_left_clean && report.facility_cleaned_scheduled;
  const facilityReasons = [
    ...new Set([textOrNull(report.facility_not_clean_reason), textOrNull(report.facility_not_cleaned_reason)]),
  ].filter(Boolean);
  const facilityState = report.facility_left_clean ? "לא בוצע הניקיון הקבוע" : "המתקן לא נשאר נקי";
  const stars = report.training_star_ids ?? [];
  const notes = textOrNull(report.trainer_notes);

  return {
    sections: [
      ...topics
        .filter((topic) => topic.said)
        .map((topic) => ({
          title: topic.title,
          attention: topic.attention === true,
          lines: topicLines(report, topic.type),
        })),
      ...(stars.length > 0
        ? [{ title: "כוכבי אימון", attention: false, lines: stars.map((id) => ({ traineeId: id, text: null })) }]
        : []),
      ...people.filter((topic) => topic.said).map((topic) => one(topic.title, topic.text, topic.attention)),
      ...(facilityOk ? [] : [one("מתקן", [facilityState, ...facilityReasons].join(". "), true)]),
      ...(notes ? [one("הערות המאמן", notes, false)] : []),
    ],
    quiet: [...topics, ...people].filter((topic) => !topic.said).map((topic) => topic.title),
    facilityOk,
  };
}

/** The list row: what the report holds, "תקין" when nothing needs care. */
export function reportLines(report: TrainerShiftReport): RowLine[] {
  const care = [
    report.has_injuries && "פציעה",
    report.has_discipline_issues && "משמעת",
    report.has_poor_mental_state && "מצב נפשי",
    report.has_parent_complaints && "תלונת הורים",
    !(report.facility_left_clean && report.facility_cleaned_scheduled) && "ניקיון",
  ].filter((word): word is string => Boolean(word));
  const focus = report.has_worked_on_focus ? "עבודה ממוקדת" : null;
  return [
    care.length > 0 ? { text: care.join(", "), tone: "attention" as const } : { text: "תקין", tone: "quiet" as const },
    ...(focus ? [{ text: focus, tone: "quiet" as const }] : []),
  ];
}

/** Every trainee a set of reports names. */
export function reportTraineeIds(reports: readonly TrainerShiftReport[]): string[] {
  return [
    ...new Set(
      reports.flatMap((report) => [
        ...CATEGORY_COLUMNS.flatMap((column) => [
          ...((report[column.traineeIdsKey] as string[] | null) ?? []),
          ...Object.keys(parsePerTrainee(report[column.perTraineeKey]) ?? {}),
        ]),
        ...(report.training_star_ids ?? []),
      ]),
    ),
  ];
}
