/**
 * The parameter editor's rules: its form state, what each section is still
 * missing, which rows are saved, and the checks run before anything is sent
 * (the three saves are separate, so a refused later one would leave half of
 * the change stored). Pure.
 */
import {
  AGE_GROUPS,
  ageRowInputSchema,
  drillRowSchema,
  parameterBaseSchema,
  type AgeRowInput,
  type DrillRowInput,
  type ParameterBaseInput,
} from "@/lib/validations/book-parameter";
import type { BookAgeRow, BookDrill, BookParameter, CanonicalPosition } from "./types";

export const PARAMETER_SECTIONS = [
  { key: "identity", title: "זיהוי" },
  { key: "drills", title: "תרגילים" },
  { key: "ages", title: "לפי גיל" },
  { key: "parents", title: "להורים" },
  { key: "verbal", title: "בעל פה" },
] as const;

export type ParameterSection = (typeof PARAMETER_SECTIONS)[number]["key"];

export interface DrillRow {
  /** Stable on this screen, also for a drill not saved yet. */
  key: string;
  id?: string;
  /** It has an extended card, which goes with it when it is deleted. */
  hasCard: boolean;
  /** Marked for deletion; still here, so it can be taken back until the save. */
  removed: boolean;
  name_he: string;
  name_en: string;
  /** Not on the screen, kept as stored. */
  muscle_he: string;
  sets_he: string;
  how_he: string;
  why_he: string;
  connect_he: string;
  muscle_ids: string[];
}

export interface AgeRow {
  key: string;
  id?: string;
  age_group: string;
  what_he: string;
  metric_value_he: string;
  recovery_he: string;
}

export interface ParameterValues {
  name_he: string;
  number: string;
  subtitle_he: string;
  age_metric_label: string;
  report_text_he: string;
  report_highlight_he: string;
  verbal_text_he: string;
  verbal_tip_he: string;
  isAllPositions: boolean;
  positions: CanonicalPosition[];
  drills: DrillRow[];
  ages: AgeRow[];
}

type StoredParameter = BookParameter & { drills: (BookDrill & { hasCard?: boolean })[]; ageRows: BookAgeRow[] };

export function parameterValues(parameter: StoredParameter): ParameterValues {
  return {
    name_he: parameter.nameHe,
    number: parameter.number === null ? "" : String(parameter.number),
    subtitle_he: parameter.subtitleHe ?? "",
    age_metric_label: parameter.ageMetricLabel ?? "",
    report_text_he: parameter.reportTextHe ?? "",
    report_highlight_he: parameter.reportHighlightHe ?? "",
    verbal_text_he: parameter.verbalTextHe ?? "",
    verbal_tip_he: parameter.verbalTipHe ?? "",
    isAllPositions: parameter.isAllPositions,
    positions: parameter.positions,
    drills: parameter.drills.map((drill) => ({
      key: drill.id,
      id: drill.id,
      hasCard: drill.hasCard ?? false,
      removed: false,
      name_he: drill.nameHe ?? "",
      name_en: drill.nameEn ?? "",
      muscle_he: drill.muscleHe ?? "",
      sets_he: drill.setsHe ?? "",
      how_he: drill.howHe ?? "",
      why_he: drill.whyHe ?? "",
      connect_he: drill.connectHe ?? "",
      muscle_ids: drill.muscleIds ?? [],
    })),
    ages: parameter.ageRows.map((row) => ({
      key: row.id,
      id: row.id,
      age_group: row.ageGroup,
      what_he: row.whatHe ?? "",
      metric_value_he: row.metricValueHe ?? "",
      recovery_he: row.recoveryHe ?? "",
    })),
  };
}

export const emptyDrill = (key: string): DrillRow => ({
  key,
  hasCard: false,
  removed: false,
  name_he: "",
  name_en: "",
  muscle_he: "",
  sets_he: "",
  how_he: "",
  why_he: "",
  connect_he: "",
  muscle_ids: [],
});

/** The next group no row has yet, so adding rows walks up the ages. */
export function emptyAge(key: string, rows: readonly AgeRow[]): AgeRow {
  const free = AGE_GROUPS.find((group) => !rows.some((row) => row.age_group === group));
  return { key, age_group: free ?? AGE_GROUPS[0], what_he: "", metric_value_he: "", recovery_he: "" };
}

/** A stored drill is only marked; one never saved is simply gone. */
export function removeDrill(rows: readonly DrillRow[], key: string): DrillRow[] {
  return rows.flatMap((row) => (row.key !== key ? [row] : row.id ? [{ ...row, removed: true }] : []));
}

export const restoreDrill = (rows: readonly DrillRow[], key: string): DrillRow[] =>
  rows.map((row) => (row.key === key ? { ...row, removed: false } : row));

const TEXT_FIELDS = ["name_he", "name_en", "sets_he", "how_he", "why_he", "connect_he"] as const;

const isBlankDrill = (row: DrillRow) =>
  TEXT_FIELDS.every((field) => row[field].trim() === "") && row.muscle_ids.length === 0;

/** The drills the save sends: not the ones marked for deletion, not rows left empty. */
export const drillsToSave = (rows: readonly DrillRow[]): DrillRow[] =>
  rows.filter((row) => !row.removed && !isBlankDrill(row));

const isNameless = (row: DrillRow) => row.name_he.trim() === "" && row.name_en.trim() === "";

/** What the sections' list says under a section's name; null when nothing is missing. */
export function sectionGap(values: ParameterValues, section: ParameterSection): string | null {
  switch (section) {
    case "identity":
      if (values.name_he.trim() === "") return "חסר שם";
      return !values.isAllPositions && values.positions.length === 0 ? "לא נבחרו עמדות" : null;
    case "drills":
      return drillsToSave(values.drills).length === 0 ? "אין תרגילים" : null;
    case "ages":
      return values.ages.length === 0 ? "אין קבוצות גיל" : null;
    case "parents":
      return values.report_text_he.trim() === "" ? "חסר טקסט לדוח" : null;
    case "verbal":
      return values.verbal_text_he.trim() === "" ? "חסר הסבר לשחקן" : null;
  }
}

export function sectionCount(values: ParameterValues, section: ParameterSection): number | null {
  if (section === "drills") return drillsToSave(values.drills).length;
  return section === "ages" ? values.ages.length : null;
}

export interface ParameterPayload {
  base: ParameterBaseInput;
  drills: DrillRowInput[];
  ages: AgeRowInput[];
}

export interface ParameterProblem {
  section: ParameterSection;
  message: string;
  /** The drill or age row to open. */
  rowKey?: string;
}

const orNull = (text: string) => text || null;

/** Everything the three saves send, or the first thing that would refuse one of them. */
export function parameterPayload(values: ParameterValues): { payload: ParameterPayload } | { problem: ParameterProblem } {
  const base = parameterBaseSchema.safeParse({
    name_he: values.name_he.trim(),
    number: values.number === "" ? null : Number(values.number),
    subtitle_he: orNull(values.subtitle_he),
    age_metric_label: orNull(values.age_metric_label),
    report_text_he: orNull(values.report_text_he),
    report_highlight_he: orNull(values.report_highlight_he),
    verbal_text_he: orNull(values.verbal_text_he),
    verbal_tip_he: orNull(values.verbal_tip_he),
    is_all_positions: values.isAllPositions,
    positions: values.positions,
  });
  if (!base.success) return { problem: baseProblem(base.error.issues[0]) };

  const kept = drillsToSave(values.drills);
  const nameless = kept.find(isNameless);
  if (nameless) return { problem: { section: "drills", message: "לתרגיל חסר שם, בעברית או באנגלית", rowKey: nameless.key } };
  const drills = kept.map((row) => ({ row, parsed: drillRowSchema.safeParse(row) }));
  const badDrill = drills.find(({ parsed }) => !parsed.success);
  if (badDrill) {
    const name = badDrill.row.name_he || badDrill.row.name_en;
    return { problem: { section: "drills", message: `אחד השדות בתרגיל "${name}" ארוך מדי`, rowKey: badDrill.row.key } };
  }

  const ages = values.ages.map((row) => ({ row, parsed: ageRowInputSchema.safeParse(row) }));
  const badAge = ages.find(({ parsed }) => !parsed.success);
  if (badAge) {
    return { problem: { section: "ages", message: `אחד השדות בקבוצת הגיל ${badAge.row.age_group} ארוך מדי`, rowKey: badAge.row.key } };
  }

  return {
    payload: {
      base: base.data,
      drills: drills.flatMap(({ parsed }) => (parsed.success ? [parsed.data] : [])),
      ages: ages.flatMap(({ parsed }) => (parsed.success ? [parsed.data] : [])),
    },
  };
}

const SECTION_OF_FIELD: Record<string, ParameterSection> = {
  age_metric_label: "ages",
  report_text_he: "parents",
  report_highlight_he: "parents",
  verbal_text_he: "verbal",
  verbal_tip_he: "verbal",
};

function baseProblem(issue: { path: PropertyKey[]; message: string }): ParameterProblem {
  const field = String(issue.path[0]);
  if (field === "number") return { section: "identity", message: "המספר צריך להיות מספר שלם" };
  return { section: SECTION_OF_FIELD[field] ?? "identity", message: issue.message };
}

/** The form after a save: deleted and empty rows gone, new drills carrying the ids they were given. */
export function afterSave(values: ParameterValues, drillIds: readonly string[]): ParameterValues {
  return {
    ...values,
    drills: drillsToSave(values.drills).map((row, index) => ({ ...row, id: row.id ?? drillIds[index] })),
  };
}
