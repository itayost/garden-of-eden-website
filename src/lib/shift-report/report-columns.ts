/**
 * The two-step Shift report form and the trainer_shift_reports columns. Pure.
 *
 * The form picks the trainees once and keeps one card per trainee; the table
 * keeps its per-category columns (an id list and a per-trainee JSONB each),
 * which the Weekly report, Goal proposals and the trainee page already read.
 * formToColumns() writes only the columns this form owns: the limitations
 * question, external visitors and parent complaints are no longer asked, so an
 * older report keeps whatever it said there.
 */

import { parsePerTrainee, type PerTraineeEntries } from "@/lib/utils/trainee-notes";
import {
  emptyCard,
  emptyShiftReport,
  WORK_TOPICS,
  type ExceptionKind,
  type ShiftReportFormData,
  type TraineeCard,
  type WorkTopic,
} from "@/lib/validations/shift-report";
import type { TrainerShiftReport } from "@/types/database";

/** A stored report, or the part of one the form reads. */
export type ShiftReportColumns = Partial<TrainerShiftReport> & { report_date: string };

type DetailsEntry = { details: string };
type CategoriesEntry = { details: string; categories: string[] };

/** The columns an earlier version of the report wrote, kept for a toggle still on. */
export type PreviousEntries = Partial<
  Record<
    | "new_trainees_per_trainee"
    | "achievements_per_trainee"
    | "video_feedback_per_trainee"
    | "injuries_per_trainee"
    | "discipline_per_trainee"
    | "mental_state_per_trainee",
    unknown
  >
>;

/** The one text the form shows for a stored exception: its first non-empty per-trainee text. */
function firstText(entries: PerTraineeEntries): string | undefined {
  return Object.values(entries)
    .map((entry) => entry.details?.trim() ?? "")
    .find((text) => text !== "");
}

function trimmedOrNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function picked(form: ShiftReportFormData): Array<[string, TraineeCard]> {
  return form.trainee_ids.map((id) => [id, form.cards[id] ?? emptyCard()]);
}

/** Entries for the trainees whose card has `flag` on, an earlier entry kept as it was. */
function toggled<E extends DetailsEntry>(
  cards: Array<[string, TraineeCard]>,
  flag: "isNew" | "improved" | "video",
  fresh: E,
  previous: unknown,
): Record<string, E | PerTraineeEntries[string]> {
  const before = parsePerTrainee(previous) ?? {};
  return Object.fromEntries(
    cards
      .filter(([, card]) => card[flag])
      .map(([id]) => [id, Object.hasOwn(before, id) ? before[id] : { ...fresh }]),
  );
}

/**
 * One exception kind's columns. An older report kept a text per trainee and
 * the form shows one; while that shown text is left as it was, each trainee
 * keeps their own stored text, so a re-save never gives one child another's.
 */
function exceptionColumns(form: ShiftReportFormData, kind: ExceptionKind, previous: unknown) {
  const on = form.has_exceptions === true && form.exception_kinds.includes(kind);
  const entry = form.exceptions[kind];
  const ids = on ? entry.traineeIds.filter((id) => form.trainee_ids.includes(id)) : [];
  const details = entry.text.trim();
  const before = parsePerTrainee(previous) ?? {};
  const unchanged = details === (firstText(before) ?? "");
  const perTrainee: Record<string, DetailsEntry> = Object.fromEntries(
    ids.map((id) => [
      id,
      unchanged && Object.hasOwn(before, id) && before[id].details?.trim() ? { details: before[id].details!.trim() } : { details },
    ]),
  );
  return { has: ids.length > 0, ids, perTrainee };
}

export function formToColumns(form: ShiftReportFormData, previous: PreviousEntries = {}) {
  const cards = picked(form);
  const ids = form.trainee_ids;

  const workedOn: Record<string, CategoriesEntry> = Object.fromEntries(
    cards.map(([id, card]) => [id, { details: card.text.trim(), categories: [...card.topics] }]),
  );
  const newTrainees = toggled(cards, "isNew", { details: "" }, previous.new_trainees_per_trainee);
  const achievements = toggled(
    cards,
    "improved",
    { details: "", categories: [] as string[] },
    previous.achievements_per_trainee,
  );
  const video = toggled(cards, "video", { details: "" }, previous.video_feedback_per_trainee);
  const praise: Record<string, DetailsEntry> = Object.fromEntries(
    cards.filter(([, card]) => card.praise).map(([id, card]) => [id, { details: card.praiseText.trim() }]),
  );

  const injury = exceptionColumns(form, "injury", previous.injuries_per_trainee);
  const discipline = exceptionColumns(form, "discipline", previous.discipline_per_trainee);
  const mood = exceptionColumns(form, "mood", previous.mental_state_per_trainee);
  const parentsOn = form.has_exceptions === true && form.exception_kinds.includes("parents");
  const parentsText = parentsOn ? trimmedOrNull(form.exceptions.parents.text) : null;

  const facilityProblem = form.facility_ok ? null : trimmedOrNull(form.facility_problem);

  return {
    report_date: form.report_date,

    has_worked_on_focus: ids.length > 0,
    worked_on_trainee_ids: [...ids],
    worked_on_per_trainee: workedOn,
    worked_on_details: null,

    trained_new_trainees: Object.keys(newTrainees).length > 0,
    new_trainees_ids: Object.keys(newTrainees),
    new_trainees_per_trainee: newTrainees,
    new_trainees_details: null,

    has_achievements: Object.keys(achievements).length > 0,
    achievements_trainee_ids: Object.keys(achievements),
    achievements_per_trainee: achievements,
    achievements_details: null,

    has_video_feedback: Object.keys(video).length > 0,
    video_feedback_trainee_ids: Object.keys(video),
    video_feedback_per_trainee: video,
    video_feedback_details: null,

    has_praise: Object.keys(praise).length > 0,
    praise_trainee_ids: Object.keys(praise),
    praise_per_trainee: praise,
    praise_details: null,

    training_star_ids: form.star_ids.filter((id) => ids.includes(id)),

    has_injuries: injury.has,
    injuries_trainee_ids: injury.ids,
    injuries_per_trainee: injury.perTrainee,
    injuries_details: null,

    has_discipline_issues: discipline.has,
    discipline_trainee_ids: discipline.ids,
    discipline_per_trainee: discipline.perTrainee,
    discipline_details: null,

    has_poor_mental_state: mood.has,
    mental_state_trainee_ids: mood.ids,
    mental_state_per_trainee: mood.perTrainee,
    mental_state_details: null,

    has_parent_seeking_staff: parentsText !== null,
    parent_seeking_details: parentsText,

    facility_left_clean: form.facility_ok,
    facility_cleaned_scheduled: form.facility_ok,
    facility_not_clean_reason: facilityProblem,
    facility_not_cleaned_reason: facilityProblem,

    trainer_notes: trimmedOrNull(form.trainer_notes),
  };
}

export type FormColumns = ReturnType<typeof formToColumns>;

// --- Reading a stored report back into the form ---

type Category = "worked_on" | "new_trainees" | "achievements" | "video_feedback" | "praise" | "injuries" | "discipline" | "mental_state";

const ID_COLUMN: Record<Category, keyof TrainerShiftReport> = {
  worked_on: "worked_on_trainee_ids",
  new_trainees: "new_trainees_ids",
  achievements: "achievements_trainee_ids",
  video_feedback: "video_feedback_trainee_ids",
  praise: "praise_trainee_ids",
  injuries: "injuries_trainee_ids",
  discipline: "discipline_trainee_ids",
  mental_state: "mental_state_trainee_ids",
};

function entriesOf(row: ShiftReportColumns, category: Category): PerTraineeEntries {
  return parsePerTrainee(row[`${category}_per_trainee` as keyof ShiftReportColumns]) ?? {};
}

function namedIn(row: ShiftReportColumns, category: Category): string[] {
  const raw: unknown = row[ID_COLUMN[category]];
  const listed = Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : [];
  return unique([...Object.keys(entriesOf(row, category)), ...listed]);
}

function unique(ids: readonly string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) === i);
}

function isWorkTopic(value: string): value is WorkTopic {
  return (WORK_TOPICS as readonly string[]).includes(value);
}

const EXCEPTION_CATEGORY = {
  injury: { category: "injuries", flag: "has_injuries", details: "injuries_details" },
  discipline: { category: "discipline", flag: "has_discipline_issues", details: "discipline_details" },
  mood: { category: "mental_state", flag: "has_poor_mental_state", details: "mental_state_details" },
} as const;

export function columnsToForm(row: ShiftReportColumns): ShiftReportFormData {
  const base = emptyShiftReport(row.report_date);
  const named = (category: Category) => new Set(namedIn(row, category));
  const isNew = named("new_trainees");
  const improved = named("achievements");
  const video = named("video_feedback");
  const praise = entriesOf(row, "praise");
  const praiseIds = named("praise");
  const workedOn = entriesOf(row, "worked_on");

  const exceptions = (["injury", "discipline", "mood"] as const).map((kind) => {
    const { category, flag, details } = EXCEPTION_CATEGORY[kind];
    const ids = namedIn(row, category);
    const own = firstText(entriesOf(row, category));
    const shared = row[details];
    const text = own ?? (typeof shared === "string" ? shared.trim() : "");
    const on = row[flag] === true || ids.length > 0;
    return { kind, on, entry: { traineeIds: ids, text } };
  });
  const parentsText = row.has_parent_seeking_staff ? (row.parent_seeking_details ?? "").trim() : "";
  const parentsOn = row.has_parent_seeking_staff === true;

  const traineeIds = unique([
    ...(["worked_on", "new_trainees", "achievements", "video_feedback", "praise"] as const).flatMap((c) =>
      namedIn(row, c),
    ),
    ...exceptions.flatMap((e) => e.entry.traineeIds),
  ]);

  const cards = Object.fromEntries(
    traineeIds.map((id): [string, TraineeCard] => {
      const entry = Object.hasOwn(workedOn, id) ? workedOn[id] : undefined;
      return [
        id,
        {
          topics: (entry?.categories ?? []).filter(isWorkTopic),
          text: entry?.details ?? "",
          isNew: isNew.has(id),
          improved: improved.has(id),
          video: video.has(id),
          praise: praiseIds.has(id),
          praiseText: (Object.hasOwn(praise, id) ? praise[id].details : undefined) ?? "",
        },
      ];
    }),
  );

  const exceptionKinds = [
    ...exceptions.filter((e) => e.on).map((e) => e.kind),
    ...(parentsOn ? (["parents"] as const) : []),
  ];
  const facilityOk = row.facility_left_clean !== false && row.facility_cleaned_scheduled !== false;
  const reasons = unique(
    [row.facility_not_clean_reason, row.facility_not_cleaned_reason]
      .map((reason) => reason?.trim() ?? "")
      .filter((reason) => reason !== ""),
  );

  return {
    ...base,
    trainee_ids: traineeIds,
    cards,
    star_ids: [...(row.training_star_ids ?? [])],
    has_exceptions: exceptionKinds.length > 0,
    exception_kinds: exceptionKinds,
    exceptions: {
      injury: exceptions[0].entry,
      discipline: exceptions[1].entry,
      mood: exceptions[2].entry,
      parents: { traineeIds: [], text: parentsText },
    },
    facility_ok: facilityOk,
    facility_problem: facilityOk ? "" : reasons.join("\n"),
    trainer_notes: row.trainer_notes ?? "",
  };
}
