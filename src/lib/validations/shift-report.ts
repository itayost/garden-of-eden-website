import { z } from "zod";

/** The longest text any field of the report takes. */
export const MAX_TEXT = 2000;

/** Achievement categories a trainee can excel in */
export const ACHIEVEMENT_CATEGORIES = [
  "כוח מתפרץ",
  "חשיבה מהירה",
  "קואורדינציה",
  "זריזות",
  "מהירות",
  "כוח רגליים",
  "כוח פלג גוף עליון",
  "יציאה מהמקום",
  "טכניקת ריצה",
  "יציבות",
  "גמישות",
  "ניתור",
  "כדרור",
] as const;

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

/** Topics a trainer can mark as worked on with a trainee: every achievement
 * category, then the work-only topics. */
export const WORK_TOPICS = [
  ...ACHIEVEMENT_CATEGORIES,
  "סיומות לשער",
  "סריקות",
  "דיוק במסירה לשער קטן",
  "השתחררות מלחץ",
  "עבודה כנגד גומיית התנגדות",
] as const;

export type WorkTopic = (typeof WORK_TOPICS)[number];

/**
 * The topics a trainee card shows up front, most used first (worked-on topics
 * of the 90 days to 2026-12-04). The rest sit behind "עוד".
 */
export const TOP_WORK_TOPICS = [
  "כוח מתפרץ",
  "יציבות",
  "כוח רגליים",
  "ניתור",
  "כוח פלג גוף עליון",
  "מהירות",
  "זריזות",
  "קואורדינציה",
] as const satisfies readonly WorkTopic[];

/** Each report names one or two Training stars (כוכבי אימון). */
export const MIN_TRAINING_STARS = 1;
export const MAX_TRAINING_STARS = 2;

/** What step 2's one question ("קרה משהו שהצוות צריך לדעת?") can be about. */
export const EXCEPTION_KINDS = ["injury", "discipline", "mood", "parents"] as const;
export type ExceptionKind = (typeof EXCEPTION_KINDS)[number];

export const EXCEPTION_LABELS: Record<ExceptionKind, string> = {
  injury: "פציעה או כאב",
  discipline: "משמעת",
  mood: "מצב רוח",
  parents: "הורים או מבקרים",
};

/** The kinds that name trainees; "parents" is about the shift, not a child. */
export const TRAINEE_EXCEPTION_KINDS = ["injury", "discipline", "mood"] as const satisfies readonly ExceptionKind[];

const text = z.string().max(MAX_TEXT);

/** A bound on every id list and the card set, above the 60 trainees a report takes, so a forged body is cheap to refuse. */
const LIST_CAP = 100;
const ids = z.array(z.string()).max(LIST_CAP);

/** One trainee's card in step 1. */
export const traineeCardSchema = z.object({
  topics: z.array(z.enum(WORK_TOPICS)).max(WORK_TOPICS.length),
  /** "מה עשיתם ומה צריך לשפר" */
  text,
  isNew: z.boolean(),
  improved: z.boolean(),
  video: z.boolean(),
  praise: z.boolean(),
  praiseText: text,
});

export type TraineeCard = z.infer<typeof traineeCardSchema>;

const exceptionSchema = z.object({
  traineeIds: ids,
  text,
});

export type ExceptionEntry = z.infer<typeof exceptionSchema>;

export const shiftReportSchema = z.object({
  report_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "נא לבחור תאריך"),
  /** Every trainee the coach trained, in the order picked. */
  trainee_ids: ids,
  cards: z
    .record(z.string(), traineeCardSchema)
    .refine((cards) => Object.keys(cards).length <= LIST_CAP, "יותר מדי מתאמנים בדוח"),
  star_ids: z.array(z.string()).max(MAX_TRAINING_STARS),
  /** null until the coach answers: step 2 never starts on "nothing happened". */
  has_exceptions: z.boolean().nullable(),
  exception_kinds: z.array(z.enum(EXCEPTION_KINDS)),
  exceptions: z.object({
    injury: exceptionSchema,
    discipline: exceptionSchema,
    mood: exceptionSchema,
    parents: exceptionSchema,
  }),
  /** The facility line of the day, facilityStatement() in report-date.ts. */
  facility_ok: z.boolean(),
  facility_problem: text,
  trainer_notes: text,
});

export type ShiftReportFormData = z.infer<typeof shiftReportSchema>;

export function emptyCard(): TraineeCard {
  return { topics: [], text: "", isNew: false, improved: false, video: false, praise: false, praiseText: "" };
}

function emptyException(): ExceptionEntry {
  return { traineeIds: [], text: "" };
}

export function emptyShiftReport(reportDate: string): ShiftReportFormData {
  return {
    report_date: reportDate,
    trainee_ids: [],
    cards: {},
    star_ids: [],
    has_exceptions: null,
    exception_kinds: [],
    exceptions: {
      injury: emptyException(),
      discipline: emptyException(),
      mood: emptyException(),
      parents: emptyException(),
    },
    // The coach ticks it: a box already ticked would be confirmed without being read.
    facility_ok: false,
    facility_problem: "",
    trainer_notes: "",
  };
}
