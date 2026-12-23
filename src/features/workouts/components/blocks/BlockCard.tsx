"use client";

import { ArrowDown, ArrowUp, BookmarkPlus, ChevronDown, Copy, Ellipsis, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  BLOCK_TYPES,
  countsMinutes,
  countsRounds,
  MAX_BLOCK_MINUTES,
  MAX_BLOCK_NAME,
  MAX_ROUNDS,
  type BlockType,
} from "@/lib/workouts/blocks";
import type { BuilderBlock } from "@/lib/workouts/builder-blocks";
import { BlockTypeMenu } from "./BlockTypeMenu";
import { ROW_GRID, WORK_COLUMNS } from "./ExerciseRow";
import { NO_SPINNER } from "./row-fields";

export interface BlockActs {
  onPatch: (patch: Partial<Pick<BuilderBlock, "name" | "rounds" | "minutes">>) => void;
  onType: (type: BlockType) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onSave: () => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

const HEAD = "text-center text-[12.5px] font-semibold text-muted-foreground";

/** One lettered block: its name, how it is done, and its exercises. */
export function BlockCard({
  block,
  letter,
  first,
  last,
  alone,
  target,
  onTarget,
  acts,
  children,
}: {
  block: BuilderBlock;
  letter: string;
  first: boolean;
  last: boolean;
  /** A saved block edited by itself: nothing to move, copy or delete. */
  alone: boolean;
  /** The exercises picked in the library beside go into this one. */
  target: boolean;
  /** Any touch of the block makes it that one. */
  onTarget?: () => void;
  acts: BlockActs;
  /** The exercises, as list items. */
  children: React.ReactNode;
}) {
  const empty = block.rows.length === 0;
  const counter = countsRounds(block.type)
    ? { field: "rounds" as const, label: "סבבים", max: MAX_ROUNDS }
    : countsMinutes(block.type)
      ? { field: "minutes" as const, label: "דקות", max: MAX_BLOCK_MINUTES }
      : null;
  const menu = [
    { icon: Copy, label: "שכפול הבלוק", run: acts.onDuplicate, disabled: empty, danger: false },
    { icon: BookmarkPlus, label: "שמירה כבלוק לשימוש חוזר", run: acts.onSave, disabled: empty, danger: false },
    { icon: ArrowUp, label: "הזזה למעלה", run: () => acts.onMove(-1), disabled: first, danger: false },
    { icon: ArrowDown, label: "הזזה למטה", run: () => acts.onMove(1), disabled: last, danger: false },
    { icon: Trash2, label: "מחיקת הבלוק", run: acts.onRemove, disabled: false, danger: true },
  ];

  return (
    <section
      aria-label={`בלוק ${letter}${block.name ? `, ${block.name}` : ""}`}
      onPointerDown={onTarget}
      onFocus={onTarget}
      className={cn("rounded-2xl border border-forest/10 bg-card p-3", target && "border-forest ring-1 ring-forest")}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-chip font-extrabold">
          {letter}
        </span>
        <Input
          value={block.name}
          maxLength={MAX_BLOCK_NAME}
          placeholder="שם הבלוק"
          aria-label={`שם בלוק ${letter}`}
          onChange={(event) => acts.onPatch({ name: event.target.value })}
          className="h-9 w-32 border-transparent bg-transparent px-1.5 font-bold shadow-none placeholder:font-normal hover:border-input max-lg:min-w-0 max-lg:flex-1"
        />
        {/* On a phone the type and its number go under the name. */}
        <div className="flex items-center gap-2 max-lg:order-last max-lg:w-full">
          <BlockTypeMenu onPick={acts.onType}>
            <Button variant="outline" className="h-9 rounded-lg px-3 font-medium" aria-label={`סוג הבלוק: ${BLOCK_TYPES[block.type].label}`}>
              {BLOCK_TYPES[block.type].label}
              <ChevronDown />
            </Button>
          </BlockTypeMenu>
          {counter && (
            <label className="flex items-center gap-1.5 text-[13.5px] text-muted-foreground">
              {counter.label}
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={counter.max}
                value={block[counter.field]}
                onChange={(event) => acts.onPatch({ [counter.field]: event.target.value })}
                className={cn(NO_SPINNER, "h-9 w-14 px-1 text-center text-foreground")}
              />
            </label>
          )}
        </div>
        <div className="flex items-center gap-1 lg:ms-auto">
          {target && <span className="text-[13px] text-muted-foreground max-2xl:sr-only">התרגילים מהמאגר נכנסים לכאן</span>}
          <Button variant="ghost" onClick={acts.onAdd} aria-label={`הוספת תרגיל לבלוק ${letter}`}>
            <Plus />
            תרגיל
          </Button>
          {!alone && (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`עוד פעולות לבלוק ${letter}`}>
                  <Ellipsis />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="rounded-xl">
                {menu.map((item) => (
                  <DropdownMenuItem
                    key={item.label}
                    disabled={item.disabled}
                    onSelect={item.run}
                    className={cn("min-h-11 gap-3", item.danger && "text-destructive focus:text-destructive")}
                  >
                    <item.icon className={cn(item.danger && "text-destructive")} />
                    {item.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {empty ? (
        <button
          type="button"
          onClick={acts.onAdd}
          className="mt-3 flex min-h-16 w-full items-center justify-center rounded-xl bg-chip/60 px-4 text-sm font-medium outline-none hover:bg-chip focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          בחירת תרגילים מהמאגר
        </button>
      ) : (
        <>
          <div aria-hidden="true" className={cn("mt-2 hidden", ROW_GRID)}>
            <span />
            <span className={cn(HEAD, "text-start")}>תרגיל</span>
            <span className={HEAD}>סטים</span>
            <span className={WORK_COLUMNS}>
              <span className={HEAD}>חזרות</span>
              <span className={HEAD}>עומס</span>
            </span>
            <span className={HEAD}>טמפו</span>
            <span className={HEAD}>מנוחה</span>
            <span className={cn(HEAD, "text-start")}>הערה</span>
          </div>
          <ol className="mt-1.5 max-lg:divide-y max-lg:divide-forest/10 max-lg:border-t max-lg:border-forest/10 lg:space-y-2">{children}</ol>
        </>
      )}
    </section>
  );
}
