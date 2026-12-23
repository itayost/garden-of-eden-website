import { FilterBar } from "@/components/admin/lists/FilterBar";
import type { Equipment } from "@/types/equipment";
import {
  EQUIPMENT_KIND_KEYS,
  EQUIPMENT_KINDS,
  EXERCISE_LEVEL_KEYS,
  EXERCISE_LEVELS,
  isEquipmentKind,
  isMovementPattern,
  MOVEMENT_PATTERN_KEYS,
  MOVEMENT_PATTERNS,
  type EquipmentKind,
  type MovementPattern,
} from "@/features/workouts/lib/exercise-options";
import { UNLINKED_EQUIPMENT_FILTER } from "@/features/workouts/lib/types";

const ALL = "all";

interface FilterValues {
  q: string;
  cat: string;
  pattern: MovementPattern | null;
  kind: EquipmentKind | null;
  level: number | null;
  equipment: string;
}

interface LibraryFilterBarProps {
  values: FilterValues;
  categories: readonly string[];
  machines: readonly Equipment[];
  resultLabel?: string;
  onChange: (next: Partial<{ [K in keyof FilterValues]: FilterValues[K] | null }>) => void;
}

/** A machine's name in a list; a switched-off one says so. */
export const machineLabel = (machine: Equipment) =>
  machine.is_active ? machine.name_he : `${machine.name_he} (לא פעיל)`;

/** The library's search and five filters. */
export function LibraryFilterBar({ values, categories, machines, resultLabel, onChange }: LibraryFilterBarProps) {
  return (
    <FilterBar
      className="[&>div:first-child]:lg:max-w-72 [&>div:first-child]:lg:basis-56"
      search={values.q}
      onSearchChange={(q) => onChange({ q: q || null })}
      searchLabel="שם בעברית או באנגלית"
      resultLabel={resultLabel}
      clearable
      filters={[
        {
          kind: "select",
          key: "cat",
          label: "קטגוריה",
          value: values.cat || ALL,
          all: ALL,
          options: [{ value: ALL, label: "כל הקטגוריות" }, ...categories.map((name) => ({ value: name, label: name }))],
          onChange: (value) => onChange({ cat: value === ALL ? null : value }),
        },
        {
          kind: "select",
          key: "pattern",
          label: "דפוס תנועה",
          value: values.pattern ?? ALL,
          all: ALL,
          options: [
            { value: ALL, label: "כל דפוסי התנועה" },
            ...MOVEMENT_PATTERN_KEYS.map((key) => ({ value: key, label: MOVEMENT_PATTERNS[key] })),
          ],
          onChange: (value) => onChange({ pattern: isMovementPattern(value) ? value : null }),
        },
        {
          kind: "select",
          key: "kind",
          label: "ציוד",
          value: values.kind ?? ALL,
          all: ALL,
          options: [
            { value: ALL, label: "כל הציוד" },
            ...EQUIPMENT_KIND_KEYS.map((key) => ({ value: key, label: EQUIPMENT_KINDS[key] })),
          ],
          onChange: (value) => onChange({ kind: isEquipmentKind(value) ? value : null }),
        },
        {
          kind: "select",
          key: "level",
          label: "רמה",
          value: values.level === null ? ALL : String(values.level),
          all: ALL,
          options: [
            { value: ALL, label: "כל הרמות" },
            ...EXERCISE_LEVEL_KEYS.map((key) => ({ value: String(key), label: EXERCISE_LEVELS[key] })),
          ],
          onChange: (value) => onChange({ level: value === ALL ? null : Number(value) }),
        },
        {
          kind: "select",
          key: "equipment",
          label: "מכשיר בסטודיו",
          value: values.equipment || ALL,
          all: ALL,
          options: [
            { value: ALL, label: "כל המכשירים בסטודיו" },
            { value: UNLINKED_EQUIPMENT_FILTER, label: "לא מקושר למכשיר" },
            ...machines.map((machine) => ({ value: machine.id, label: machineLabel(machine) })),
          ],
          onChange: (value) => onChange({ equipment: value === ALL ? null : value }),
        },
      ]}
    />
  );
}
