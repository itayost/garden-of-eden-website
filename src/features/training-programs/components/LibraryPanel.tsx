"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useDebouncedCallback } from "use-debounce";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { exerciseName } from "@/features/workouts/components/library/ExerciseList";
import { freshKey } from "@/features/workouts/components/blocks/fresh-key";
import { listExercises, listMainCategories } from "@/features/workouts/lib/actions";
import {
  EQUIPMENT_KINDS,
  equipmentKindsText,
  MOVEMENT_PATTERN_KEYS,
  MOVEMENT_PATTERNS,
  orderCategories,
  type EquipmentKind,
} from "@/features/workouts/lib/exercise-options";
import { EXERCISES_PAGE_SIZE, type ExerciseFilters, type WorkoutExercise } from "@/features/workouts/lib/types";
import { useRemoteList } from "@/hooks/useRemoteList";
import { cn } from "@/lib/utils";
import { exerciseToBuilderRow } from "@/lib/utils/session-import";
import type { SessionBuilderRow } from "@/types/training-session";
import { MissingExerciseDialog } from "./MissingExerciseDialog";

const ALL = "all";
const SEARCH_ID = "library-search";

/** The equipment one trainee has, to look only for what they can do. */
export interface OwnKinds {
  /** The trainee's first name. */
  name: string;
  kinds: readonly EquipmentKind[];
}

interface LibraryPanelProps {
  /** The letter of the block the exercises go into. */
  letter: string;
  /** The exercises already in the day. */
  inDay: ReadonlySet<string>;
  own: OwnKinds | null;
  onAdd: (row: SessionBuilderRow) => void;
  className?: string;
}

async function readPage({ filters, page }: { filters: ExerciseFilters; page: number }) {
  const result = await listExercises(filters, page);
  if ("error" in result) throw new Error(result.error);
  return result;
}

/** Puts the cursor in the open library's search. */
export const focusLibrary = () => document.getElementById(SEARCH_ID)?.focus();

/** The exercise library beside the day being built: every "+" puts the exercise into the marked block at once. */
export function LibraryPanel({ letter, inDay, own, onAdd, className }: LibraryPanelProps) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL);
  const [pattern, setPattern] = useState(ALL);
  const [onlyOwn, setOnlyOwn] = useState(true);
  const [page, setPage] = useState(0);
  const [categories, setCategories] = useState<readonly string[]>(() => orderCategories([]));
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    listMainCategories().then(setCategories, () => undefined);
  }, []);

  const within = own && onlyOwn ? own.kinds : undefined;
  const { data, loading } = useRemoteList(
    {
      filters: {
        search,
        mainCategory: category === ALL ? undefined : category,
        pattern: pattern === ALL ? undefined : pattern,
        within,
      } satisfies ExerciseFilters,
      page,
    },
    readPage,
    null,
    () => toast.error("שגיאה בטעינת התרגילים. רעננו את הדף."),
  );
  const applySearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(0);
  }, 300);
  /** Every new filter starts at its first page. */
  const refilter = (change: () => void) => {
    change();
    setPage(0);
  };

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const pages = Math.ceil(total / EXERCISES_PAGE_SIZE);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="space-y-2.5 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={SEARCH_ID}
            type="search"
            value={text}
            placeholder="חיפוש תרגיל"
            aria-label="חיפוש תרגיל במאגר"
            onChange={(event) => {
              setText(event.target.value);
              applySearch(event.target.value);
            }}
            className="h-11 rounded-xl ps-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <FilterSelect
            label="קטגוריה"
            value={category}
            onChange={(value) => refilter(() => setCategory(value))}
            options={[{ value: ALL, label: "קטגוריה" }, ...categories.map((name) => ({ value: name, label: name }))]}
          />
          <FilterSelect
            label="דפוס תנועה"
            value={pattern}
            onChange={(value) => refilter(() => setPattern(value))}
            options={[
              { value: ALL, label: "תנועה" },
              ...MOVEMENT_PATTERN_KEYS.map((key) => ({ value: key, label: MOVEMENT_PATTERNS[key] })),
            ]}
          />
        </div>
        {own && (
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl bg-chip px-3 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-bold">רק הציוד שיש ל{own.name}</span>
              <span className="block text-[13px] text-muted-foreground">
                {own.kinds
                  .filter((kind) => kind !== "bw")
                  .map((kind) => EQUIPMENT_KINDS[kind])
                  .join(", ")}
              </span>
            </span>
            <Switch checked={onlyOwn} onCheckedChange={(on) => refilter(() => setOnlyOwn(on))} />
          </label>
        )}
        <p role="status" className="text-[13px] text-muted-foreground tabular-nums">
          {!data ? "טוען תרגילים..." : total === 1 ? "תרגיל אחד מתאים" : `${total} תרגילים מתאימים`}
        </p>
      </div>

      <div className={cn("min-h-0 flex-1 overflow-y-auto", loading && data && "opacity-60")}>
        {data && rows.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            אין תרגיל כזה{within ? " עם הציוד הזה" : ""}.
          </p>
        )}
        <ul className="divide-y divide-forest/10">
          {rows.map((exercise) => (
            <ExerciseLine
              key={exercise.id}
              exercise={exercise}
              letter={letter}
              inDay={inDay.has(exercise.id)}
              onAdd={() => onAdd(exerciseToBuilderRow(exercise, freshKey()))}
            />
          ))}
        </ul>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-forest/10 pt-2 text-sm">
            <Button variant="ghost" size="icon" className="size-11" aria-label="העמוד הקודם" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}>
              <ChevronRight />
            </Button>
            <span className="text-muted-foreground tabular-nums">
              {page + 1} מתוך {pages}
            </span>
            <Button variant="ghost" size="icon" className="size-11" aria-label="העמוד הבא" disabled={page >= pages - 1 || loading} onClick={() => setPage(page + 1)}>
              <ChevronLeft />
            </Button>
          </div>
        )}
      </div>

      <Button variant="outline" size="tap" className="mt-3 w-full" onClick={() => setMissing(true)}>
        <Plus />
        תרגיל שחסר במאגר
      </Button>
      {missing && (
        <MissingExerciseDialog name={text} categories={categories} letter={letter} onAdd={onAdd} onClose={() => setMissing(false)} />
      )}
    </div>
  );
}

function ExerciseLine({
  exercise,
  letter,
  inDay,
  onAdd,
}: {
  exercise: WorkoutExercise;
  letter: string;
  inDay: boolean;
  onAdd: () => void;
}) {
  const name = exerciseName(exercise);
  return (
    <li className="flex min-h-15 items-center gap-2 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold leading-snug">{name}</span>
        <span className="block text-[13px] leading-snug text-muted-foreground">
          {[exercise.movementPattern && MOVEMENT_PATTERNS[exercise.movementPattern], exercise.equipmentName ?? equipmentKindsText(exercise.equipmentKinds)]
            .filter(Boolean)
            .join(" · ") || exercise.mainCategory}
        </span>
      </span>
      {inDay && <span className="shrink-0 rounded-full bg-chip px-2 py-0.5 text-xs font-medium">באימון</span>}
      <Button variant="outline" size="icon" className="size-11 rounded-xl xl:size-9" aria-label={`הוספת ${name} לבלוק ${letter}`} onClick={onAdd}>
        <Plus />
      </Button>
    </li>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select dir="rtl" value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full min-w-0 rounded-xl data-[size=default]:h-11 xl:data-[size=default]:h-10 [&>span]:truncate">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
