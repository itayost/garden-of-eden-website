"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetDialogContent } from "@/components/ui/sheet-dialog";
import { cn } from "@/lib/utils";
import { countsRounds, MAX_ROUNDS } from "@/lib/workouts/blocks";
import type { BuilderBlock } from "@/lib/workouts/builder-blocks";
import type { SessionBuilderRow } from "@/types/training-session";
import { rowActItems, type RowActs } from "./ExerciseRow";
import { NO_SPINNER, NOTE, REST, RowInput, SetsInput, TEMPO, workFields, type RowField } from "./row-fields";

const BOX = "h-12 text-base";

/** An exercise opened on a phone: every box with its name, and what else can be done with it. */
export function ExerciseSheet({
  row,
  code,
  block,
  acts,
  logged,
  onRounds,
  onClose,
}: {
  row: SessionBuilderRow;
  code: string;
  block: BuilderBlock;
  acts: RowActs;
  logged?: string;
  onRounds: (rounds: string) => void;
  onClose: () => void;
}) {
  const idFor = (name: string) => `sheet-${name}-${row.key}`;
  const labelled = (def: RowField) => (
    <div key={def.field} className="min-w-0 flex-1 space-y-1.5">
      <Label htmlFor={idFor(def.field)}>{def.label}</Label>
      <span className="flex">
        <RowInput row={row} def={def} onPatch={acts.onPatch} id={idFor(def.field)} className={BOX} />
      </span>
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <SheetDialogContent
        dir="rtl"
        tabIndex={-1}
        // Focus the sheet, not its first box: that would open the phone's keyboard over it.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <DialogHeader className="px-4 pt-4 pb-3 text-start sm:px-6 sm:pt-6">
          <DialogTitle className="pe-8">
            <span dir="ltr">{code}</span> · {row.exerciseName}
          </DialogTitle>
          <DialogDescription className={cn(!logged && "sr-only", "font-semibold text-done-ink")}>{logged ?? "עריכת התרגיל באימון"}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 sm:px-6">
          <div className="grid grid-cols-2 gap-3">
            {block.type === "regular" && (
              <div className="space-y-1.5">
                <Label htmlFor={idFor("sets")}>סטים</Label>
                <SetsInput row={row} onPatch={acts.onPatch} id={idFor("sets")} className={BOX} />
              </div>
            )}
            {countsRounds(block.type) && (
              <div className="space-y-1.5">
                <Label htmlFor={idFor("rounds")}>סבבים בבלוק</Label>
                <Input
                  id={idFor("rounds")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_ROUNDS}
                  value={block.rounds}
                  onChange={(event) => onRounds(event.target.value)}
                  className={cn(NO_SPINNER, "text-center", BOX)}
                />
              </div>
            )}
            {[...workFields(row), TEMPO, REST].map(labelled)}
          </div>
          {labelled(NOTE)}
          <ul className="overflow-hidden rounded-2xl border border-forest/10">
            {rowActItems(acts).map((item) => (
              <li key={item.label} className="border-t border-forest/10 first:border-t-0">
                <button
                  type="button"
                  disabled={item.disabled}
                  onClick={item.run}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 px-3.5 text-start font-medium outline-none focus-visible:bg-chip disabled:opacity-40",
                    item.danger && "text-destructive",
                  )}
                >
                  <item.icon className="size-4.5" aria-hidden="true" />
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-t border-forest/10 px-4 py-3 sm:px-6">
          <Button variant="brand" size="tap" className="h-12 w-full" onClick={onClose}>
            אישור
          </Button>
        </div>
      </SheetDialogContent>
    </Dialog>
  );
}
