import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DEFAULT_WEIGHT_STEP_KG, resolveTrackingProfile } from "@/lib/utils/performance-profile";
import { MEASURE_BOUNDS } from "@/lib/validations/measures";
import { MAX_REST_SECONDS, MAX_TEMPO_LENGTH } from "@/lib/workouts/blocks";
import type { SessionBuilderRow } from "@/types/training-session";

/** A number box with no arrows: they leave no room for the number in a narrow column. */
export const NO_SPINNER =
  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

/** The fields of a row that hold text; `targetSets` is the one number. */
type TextField =
  | "targetReps"
  | "targetLoad"
  | "targetRepsNum"
  | "targetWeightKg"
  | "targetDurationSeconds"
  | "targetDistanceM"
  | "tempo"
  | "restSeconds"
  | "notes";

export interface RowField {
  field: TextField;
  label: string;
  /** Shown inside the box, where the column's name does not say it. */
  unit?: string;
  number?: { min: number; max: number; step?: number };
  maxLength?: number;
  /** "3-1-1" reads left to right. */
  ltr?: boolean;
}

const REPS: RowField = { field: "targetReps", label: "חזרות", maxLength: 300 };
const LOAD: RowField = { field: "targetLoad", label: "עומס", maxLength: 300 };

/**
 * What the exercise is measured by. On a studio machine, one number per
 * measure it records (a treadmill has time and distance); on no machine, free
 * text, where "8-10", "עד כשל" and "RPE 7" live. A machine that does not count
 * reps keeps the free text for them.
 */
export function workFields(row: SessionBuilderRow): RowField[] {
  if (!row.equipment) return [REPS, LOAD];
  const profile = resolveTrackingProfile(row.equipment);
  return [
    row.equipment.tracks_reps ? { field: "targetRepsNum", label: "חזרות", number: MEASURE_BOUNDS.reps } : REPS,
    ...(profile.tracksWeight
      ? [
          {
            field: "targetWeightKg",
            label: "משקל",
            unit: 'ק"ג',
            number: { ...MEASURE_BOUNDS.weightKg, step: row.equipment.weight_step_kg ?? DEFAULT_WEIGHT_STEP_KG },
          } satisfies RowField,
        ]
      : []),
    ...(profile.tracksDuration
      ? [{ field: "targetDurationSeconds", label: "זמן בשניות", unit: "שנ׳", number: MEASURE_BOUNDS.durationSeconds } satisfies RowField]
      : []),
    ...(profile.tracksDistance
      ? [{ field: "targetDistanceM", label: "מרחק במטרים", unit: "מ׳", number: MEASURE_BOUNDS.distanceM } satisfies RowField]
      : []),
  ];
}

export const TEMPO: RowField = { field: "tempo", label: "טמפו", maxLength: MAX_TEMPO_LENGTH, ltr: true };
export const REST: RowField = { field: "restSeconds", label: "מנוחה, בשניות", number: { min: 0, max: MAX_REST_SECONDS } };
export const NOTE: RowField = { field: "notes", label: "הערה לשחקן", maxLength: 300 };

/** One of a row's boxes. Its name is always said: by a label in the phone's sheet, by `aria-label` in the grid. */
export function RowInput({
  row,
  def,
  onPatch,
  id,
  className,
  placeholder,
}: {
  row: SessionBuilderRow;
  def: RowField;
  onPatch: (patch: Partial<SessionBuilderRow>) => void;
  /** Given when a visible label points at the box. */
  id?: string;
  className?: string;
  placeholder?: string;
}) {
  const input = (
    <Input
      id={id}
      aria-label={id ? undefined : `${def.label}, ${row.exerciseName}`}
      type={def.number ? "number" : "text"}
      inputMode={def.number ? (def.number.step ? "decimal" : "numeric") : undefined}
      min={def.number?.min}
      max={def.number?.max}
      step={def.number ? (def.number.step ?? 1) : undefined}
      maxLength={def.maxLength}
      dir={def.ltr && row[def.field] ? "ltr" : undefined}
      placeholder={placeholder}
      value={row[def.field]}
      onChange={(event) => onPatch({ [def.field]: event.target.value })}
      className={cn(NO_SPINNER, def.field !== "notes" && "text-center", def.unit && "pe-8 ps-1.5", className)}
    />
  );
  if (!def.unit) return input;
  return (
    <span className="relative min-w-0 flex-1">
      {input}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-2 flex items-center text-xs text-muted-foreground">
        {def.unit}
      </span>
    </span>
  );
}

/** The sets box; the only number a row keeps as a number. */
export function SetsInput({
  row,
  onPatch,
  id,
  className,
}: {
  row: SessionBuilderRow;
  onPatch: (patch: Partial<SessionBuilderRow>) => void;
  id?: string;
  className?: string;
}) {
  return (
    <Input
      id={id}
      aria-label={id ? undefined : `סטים, ${row.exerciseName}`}
      type="number"
      inputMode="numeric"
      min={MEASURE_BOUNDS.sets.min}
      max={MEASURE_BOUNDS.sets.max}
      value={row.targetSets ?? ""}
      onChange={(event) => onPatch({ targetSets: event.target.value === "" ? null : Number(event.target.value) })}
      className={cn(NO_SPINNER, "text-center", className)}
    />
  );
}
