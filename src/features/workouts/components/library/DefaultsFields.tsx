"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { MeasureBadges } from "@/components/admin/equipment/MeasureBadges";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { numText, resolveDefaults } from "@/lib/utils/performance-profile";
import type { ExerciseInput } from "@/lib/validations/workout-exercise";
import type { Equipment } from "@/types/equipment";

type DefaultName = Extract<keyof ExerciseInput, `default_${string}`>;

interface DefaultField {
  name: DefaultName;
  label: string;
  /** Digits only; the rest are free text. */
  number?: boolean;
  /** Read left to right, such as "3-1-1". */
  ltr?: boolean;
  /** What stands in the empty field: the machine's own number, or the unit. */
  inherited?: number | null;
  hint?: string;
}

/**
 * What a coach starts from when adding the exercise to a workout. On a studio
 * machine these are the measures the machine records, each empty one taken
 * from the machine; with no machine they are words, such as "8-10" and "RPE 7".
 */
export function DefaultsFields({ machines }: { machines: readonly Equipment[] }) {
  const { control, register, formState } = useFormContext<ExerciseInput>();
  const machineId = useWatch({ control, name: "equipment_id" });
  const machine = machines.find((item) => item.id === machineId) ?? null;
  const fields = machine ? machineFields(machine) : WORD_FIELDS;
  const errors = fields.flatMap(({ name }) => formState.errors[name]?.message ?? []);

  return (
    <div role="group" aria-labelledby="ex-defaults" className="space-y-1.5">
      <p id="ex-defaults" className="text-sm font-medium leading-none">
        ברירת מחדל בבנייה
      </p>
      {machine && (
        <p className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
          נמדד במכשיר: <MeasureBadges measures={machine} /> שדה ריק לוקח את המספר של המכשיר.
        </p>
      )}
      <div className={cn("grid gap-2", machine ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5")}>
        {fields.map(({ name, label, number, ltr, inherited, hint }) => (
          <div key={name} className="min-w-0 space-y-1">
            <Label htmlFor={`ex-${name}`} className="text-[13px] font-normal text-muted-foreground">
              {label}
            </Label>
            <Input
              id={`ex-${name}`}
              type={number ? "number" : "text"}
              inputMode={number ? "decimal" : undefined}
              step={number ? "any" : undefined}
              dir={ltr ? "ltr" : undefined}
              placeholder={hint ?? numText(inherited)}
              aria-invalid={Boolean(formState.errors[name])}
              className="h-11 rounded-xl px-2 text-center"
              {...register(name)}
            />
          </div>
        ))}
      </div>
      {errors.map((message) => (
        <p key={message} role="alert" className="text-[13px] text-destructive">
          {message}
        </p>
      ))}
    </div>
  );
}

const PACE_FIELDS: DefaultField[] = [
  { name: "default_tempo", label: "טמפו", ltr: true },
  { name: "default_rest_seconds", label: "מנוחה", number: true, hint: "שנ'" },
];

const WORD_FIELDS: DefaultField[] = [
  { name: "default_sets", label: "סטים", number: true },
  { name: "default_reps_he", label: "חזרות" },
  { name: "default_load_he", label: "עומס" },
  ...PACE_FIELDS,
];

function machineFields(machine: Equipment): DefaultField[] {
  const inherited = resolveDefaults(null, machine);
  return [
    { name: "default_sets", label: "סטים", number: true, inherited: inherited.sets },
    ...(machine.tracks_reps
      ? [{ name: "default_reps", label: "חזרות", number: true, inherited: inherited.reps } as const]
      : []),
    ...(machine.tracks_weight
      ? [{ name: "default_weight_kg", label: 'משקל (ק"ג)', number: true, inherited: inherited.weightKg } as const]
      : []),
    ...(machine.tracks_duration
      ? [{ name: "default_duration_seconds", label: "זמן (שנ')", number: true, inherited: inherited.durationSeconds } as const]
      : []),
    ...(machine.tracks_distance
      ? [{ name: "default_distance_m", label: "מרחק (מ')", number: true, inherited: inherited.distanceM } as const]
      : []),
    ...PACE_FIELDS,
  ];
}
