"use client";

import { ArrowDown, ArrowUp, ChevronLeft, Ellipsis, Replace, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatExerciseTarget } from "@/lib/schedule/roster-exercise";
import { cn } from "@/lib/utils";
import { countsRounds } from "@/lib/workouts/blocks";
import type { BuilderBlock } from "@/lib/workouts/builder-blocks";
import type { SessionBuilderRow } from "@/types/training-session";
import { NOTE, REST, RowInput, SetsInput, TEMPO, workFields } from "./row-fields";

/** The columns of a block on a computer; the header row uses the same ones. */
export const ROW_GRID =
  "lg:grid lg:grid-cols-[2rem_minmax(7.5rem,1.5fr)_3.25rem_minmax(10rem,1.15fr)_3.75rem_3.25rem_minmax(5rem,1fr)_2.25rem] lg:items-center lg:gap-1.5";

/** The boxes of what is done (reps, load, or what a machine records), two to a line; a load is often words ("מאמץ מרבי"), so it gets more. */
export const WORK_COLUMNS = "grid min-w-0 grid-cols-[5fr_7fr] gap-1.5";

/** What can be done with an exercise beside filling it in; the same list on a computer and in the phone's sheet. */
export interface RowActs {
  onPatch: (patch: Partial<SessionBuilderRow>) => void;
  onSwap: () => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

const toNumber = (text: string) => (text === "" ? null : Number(text));

/** The row in one line, as the phone shows it closed. */
export function rowSummary(row: SessionBuilderRow, type: BuilderBlock["type"]): string {
  return formatExerciseTarget({
    target_sets: type === "regular" ? row.targetSets : null,
    target_reps_he: row.targetReps || null,
    target_reps: toNumber(row.targetRepsNum),
    target_load_he: row.targetLoad || null,
    target_weight_kg: toNumber(row.targetWeightKg),
    target_duration_seconds: toNumber(row.targetDurationSeconds),
    target_distance_m: toNumber(row.targetDistanceM),
    tempo: row.tempo || null,
    rest_seconds: toNumber(row.restSeconds),
  });
}

export function rowActItems(acts: RowActs) {
  return [
    { icon: Replace, label: "החלפה בתרגיל אחר", run: acts.onSwap, disabled: false, danger: false },
    { icon: ArrowUp, label: "הזזה למעלה", run: () => acts.onMove(-1), disabled: !acts.canMoveUp, danger: false },
    { icon: ArrowDown, label: "הזזה למטה", run: () => acts.onMove(1), disabled: !acts.canMoveDown, danger: false },
    { icon: Trash2, label: "הסרה מהאימון", run: acts.onRemove, disabled: false, danger: true },
  ];
}

/**
 * One exercise of a block: a line of boxes on a computer, on a phone its name
 * and target, which open the sheet.
 */
export function ExerciseRow({
  row,
  code,
  block,
  acts,
  logged,
  onOpen,
}: {
  row: SessionBuilderRow;
  code: string;
  block: BuilderBlock;
  acts: RowActs;
  /** What the trainee already did on it. */
  logged?: string;
  onOpen: () => void;
}) {
  const summary = rowSummary(row, block.type);
  const doneLine = logged && <p className="text-[13px] font-semibold text-done-ink tabular-nums">{logged}</p>;

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-14 w-full items-center gap-2.5 rounded-lg py-1.5 text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring lg:hidden"
      >
        <strong dir="ltr" className="w-6 shrink-0 text-sm tabular-nums">
          {code}
        </strong>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{row.exerciseName}</span>
          <span className="block text-[13.5px] text-muted-foreground tabular-nums">{summary || "בלי יעד"}</span>
          {doneLine}
        </span>
        <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
      </button>

      <div className="hidden lg:block">
        <div className={ROW_GRID}>
          <strong dir="ltr" className="text-center text-sm tabular-nums">
            {code}
          </strong>
          <span className="min-w-0 text-sm font-semibold leading-tight">{row.exerciseName}</span>
          {block.type === "regular" ? (
            <SetsInput row={row} onPatch={acts.onPatch} className="h-9 px-1" />
          ) : (
            <span className="text-center text-sm text-muted-foreground tabular-nums">
              {countsRounds(block.type) ? block.rounds || "-" : "-"}
            </span>
          )}
          <span className={WORK_COLUMNS}>
            {workFields(row).map((def) => (
              <RowInput key={def.field} row={row} def={def} onPatch={acts.onPatch} className="h-9 px-1" />
            ))}
          </span>
          <RowInput row={row} def={TEMPO} onPatch={acts.onPatch} className="h-9 px-1" />
          <RowInput row={row} def={REST} onPatch={acts.onPatch} className="h-9 px-1" />
          <RowInput row={row} def={NOTE} onPatch={acts.onPatch} className="h-9 px-2" placeholder="הערה" />
          <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`עוד: ${row.exerciseName}`}>
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              {rowActItems(acts).map((item) => (
                <DropdownMenuItem
                  key={item.label}
                  disabled={item.disabled}
                  onSelect={item.run}
                  className={cn("min-h-10 gap-3", item.danger && "text-destructive focus:text-destructive")}
                >
                  <item.icon className={cn(item.danger && "text-destructive")} />
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {(doneLine || row.seededFromEquipment) && (
          <div className="ps-9.5">
            {row.seededFromEquipment && (
              <p className="text-xs text-muted-foreground">ברירת מחדל מהציוד{row.equipment ? ` · ${row.equipment.name_he}` : ""}</p>
            )}
            {doneLine}
          </div>
        )}
      </div>
    </li>
  );
}
