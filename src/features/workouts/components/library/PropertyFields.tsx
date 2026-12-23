"use client";

import { useState } from "react";
import { useController, useFormContext, useWatch } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  EQUIPMENT_KIND_KEYS,
  EQUIPMENT_KINDS,
  EXERCISE_LEVEL_KEYS,
  EXERCISE_LEVELS,
  isMovementPattern,
  MOVEMENT_PATTERN_KEYS,
  MOVEMENT_PATTERNS,
  type EquipmentKind,
} from "@/features/workouts/lib/exercise-options";
import type { ExerciseInput } from "@/lib/validations/workout-exercise";
import type { Equipment } from "@/types/equipment";
import { FIELD_CLASS, FormField } from "./FormField";
import { machineLabel } from "./LibraryFilterBar";

const NONE = "none";
/** Kinds shown before "עוד"; a picked one is always shown. */
const KINDS_UP_FRONT = 6;

export function PatternField() {
  const { control, setValue } = useFormContext<ExerciseInput>();
  const value = useWatch({ control, name: "movement_pattern" });
  return (
    <FormField id="ex-pattern" label="דפוס תנועה">
      <Select
        dir="rtl"
        value={value ?? NONE}
        onValueChange={(key) =>
          setValue("movement_pattern", isMovementPattern(key) ? key : null, { shouldDirty: true })
        }
      >
        <SelectTrigger id="ex-pattern" className={`w-full data-[size=default]:h-11 ${FIELD_CLASS}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>לא נבחר</SelectItem>
          {MOVEMENT_PATTERN_KEYS.map((key) => (
            <SelectItem key={key} value={key}>
              {MOVEMENT_PATTERNS[key]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

export function LevelField() {
  const { control, setValue } = useFormContext<ExerciseInput>();
  const value = useWatch({ control, name: "level" });
  return (
    <ChoiceGroup label="רמה">
      {EXERCISE_LEVEL_KEYS.map((key) => (
        <Choice
          key={key}
          picked={key === value}
          // A second tap takes the level off.
          onClick={() => setValue("level", key === value ? null : key, { shouldDirty: true })}
        >
          {EXERCISE_LEVELS[key]}
        </Choice>
      ))}
    </ChoiceGroup>
  );
}

export function KindsField() {
  const { control, setValue } = useFormContext<ExerciseInput>();
  const value = useWatch({ control, name: "equipment_kinds" });
  const [all, setAll] = useState(false);
  // What was picked when the form opened stays up front, so nothing jumps on a tap.
  const [upFront] = useState(() =>
    EQUIPMENT_KIND_KEYS.filter((key, index) => index < KINDS_UP_FRONT || value.includes(key)),
  );
  const shown = all ? EQUIPMENT_KIND_KEYS : upFront;

  // Kept in the list's order, so untouched and re-picked read the same.
  const toggle = (kind: EquipmentKind) =>
    setValue(
      "equipment_kinds",
      EQUIPMENT_KIND_KEYS.filter((key) => (key === kind ? !value.includes(key) : value.includes(key))),
      { shouldDirty: true },
    );

  return (
    <ChoiceGroup label="ציוד">
      {shown.map((key) => (
        <Choice key={key} picked={value.includes(key)} onClick={() => toggle(key)}>
          {EQUIPMENT_KINDS[key]}
        </Choice>
      ))}
      {!all && (
        <Choice onClick={() => setAll(true)}>עוד {EQUIPMENT_KIND_KEYS.length - upFront.length}</Choice>
      )}
    </ChoiceGroup>
  );
}

export function MachineField({ machines }: { machines: readonly Equipment[] }) {
  const { control } = useFormContext<ExerciseInput>();
  // Registered, unlike the fields above: the form resets it alone when the list links a machine.
  const { field: { value, onChange } } = useController({ control, name: "equipment_id" });
  // While the catalog loads the picked machine has no name yet; the id is kept.
  const loading = Boolean(value) && !machines.some((machine) => machine.id === value);
  return (
    <FormField id="ex-machine" label="מכשיר בסטודיו (לסריקת הקוד)">
      <Select
        dir="rtl"
        value={value ?? NONE}
        onValueChange={(id) => id && onChange(id === NONE ? null : id)}
      >
        <SelectTrigger id="ex-machine" className={`w-full data-[size=default]:h-11 ${FIELD_CLASS}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>ללא</SelectItem>
          {loading && value && <SelectItem value={value}>המכשיר המקושר</SelectItem>}
          {machines.map((machine) => (
            <SelectItem key={machine.id} value={machine.id}>
              {machineLabel(machine)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

function ChoiceGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="space-y-1.5">
      <p className="text-sm font-medium leading-none" aria-hidden="true">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

interface ChoiceProps {
  /** Left out for a button that only opens more. */
  picked?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function Choice({ picked, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onClick}
      className={cn(
        "h-11 rounded-xl px-3.5 text-sm outline-none ring-inset transition-colors hover:bg-chip/50 focus-visible:ring-[3px] focus-visible:ring-ring lg:h-10",
        picked ? "bg-chip font-bold ring-2 ring-forest" : "ring-1 ring-forest/15",
      )}
    >
      {children}
    </button>
  );
}
