"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { EquipmentFormInput } from "@/lib/validations/exercise-log";
import { MEASURE_DEFS, type MeasureDef } from "@/lib/validations/measures";

/** Each measure's default input. Only the label and the step differ. */
const DEFAULT_INPUTS: Record<MeasureDef["field"], { label: string; step?: string }> = {
  tracksReps: { label: "חזרות" },
  tracksWeight: { label: 'משקל (ק"ג)', step: "0.5" },
  tracksDuration: { label: "זמן (שניות)" },
  tracksDistance: { label: "מרחק (מטרים)" },
};

const WEIGHT_INPUTS = [
  { field: "weightMinKg", label: "משקל מינימום" },
  { field: "weightMaxKg", label: "משקל מקסימום" },
  { field: "weightStepKg", label: "קפיצות משקל" },
] as const;

/**
 * What the machine measures, and the numbers a coach and a trainee start from.
 *
 * Every default is shown only while its own measure is on. That is not only
 * tidiness: the schema rejects a default for a measure the machine does not
 * track, so a hidden field holding a stale value would block the save.
 */
export function EquipmentTrackingFields({ form, disabled }: { form: UseFormReturn<EquipmentFormInput>; disabled: boolean }) {
  const { register, setValue, control } = form;
  const picked = useWatch({ control, name: MEASURE_DEFS.map((measure) => measure.field) });
  const on = MEASURE_DEFS.filter((_, index) => Boolean(picked[index]));
  const isOn = (measure: MeasureDef) => on.includes(measure);

  const toggle = (measure: MeasureDef) => {
    const next = !isOn(measure);
    setValue(measure.field, next, { shouldValidate: true, shouldDirty: true });
    if (next) return;
    setValue(measure.defaultField, "", { shouldValidate: true, shouldDirty: true });
    if (measure.field === "tracksWeight") {
      for (const { field } of WEIGHT_INPUTS) setValue(field, "", { shouldDirty: true });
    }
  };

  const number = (field: keyof EquipmentFormInput, label: string, step?: string) => (
    <div key={field} className="space-y-1.5">
      <Label htmlFor={`equipment-${field}`}>{label}</Label>
      <Input
        id={`equipment-${field}`}
        type="number"
        inputMode="decimal"
        step={step}
        disabled={disabled}
        className="h-11 rounded-xl"
        {...register(field)}
      />
    </div>
  );

  return (
    <>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium leading-none">מה נמדד במכשיר</legend>
        <div className="flex flex-wrap gap-2 pt-1.5">
          {MEASURE_DEFS.map((measure) => (
            <button
              key={measure.field}
              type="button"
              onClick={() => toggle(measure)}
              disabled={disabled}
              aria-pressed={isOn(measure)}
              className={cn(
                "h-11 rounded-xl px-4 text-sm outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-50 lg:h-10",
                isOn(measure) ? "bg-chip font-bold ring-2 ring-forest" : "bg-card font-medium ring-1 ring-forest/15 hover:bg-chip/50",
              )}
            >
              {measure.label}
            </button>
          ))}
        </div>
        <Hint>אלה השדות שהמתאמן ימלא. חבל קפיצה לא יראה שדה משקל בכלל.</Hint>
      </fieldset>

      {picked[0] && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-3 items-end gap-2.5">{WEIGHT_INPUTS.map(({ field, label }) => number(field, label, "0.5"))}</div>
          <Hint>הקפיצות קובעות את כפתורי הפלוס והמינוס אצל המתאמן.</Hint>
        </div>
      )}

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-bold leading-none">ברירת מחדל</legend>
        <div className="grid grid-cols-2 gap-2.5 pt-1.5">
          {/* Sets fit every machine, so they stand outside the measures. */}
          {number("defaultSets", "סטים")}
          {on.map((measure) => number(measure.defaultField, DEFAULT_INPUTS[measure.field].label, DEFAULT_INPUTS[measure.field].step))}
        </div>
        <Hint>מה שהמאמן יראה מוכן כשיוסיף תרגיל על המכשיר הזה. אפשר להשאיר ריק.</Hint>
      </fieldset>
    </>
  );
}

/** What a field is for, under it. */
export function Hint({ children }: { children: string }) {
  return <p className="text-[13px] leading-snug text-muted-foreground">{children}</p>;
}
