"use client";

import { useState } from "react";
import { BookmarkPlus, CalendarPlus, Copy, Grid3X3, History, LayoutTemplate, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CopyFromProgramDialog } from "@/components/admin/schedule/CopyFromProgramDialog";
import { CopyFromTemplateDialog } from "@/components/admin/schedule/CopyFromTemplateDialog";
import { SaveAsTemplateDialog } from "@/components/admin/schedule/SaveAsTemplateDialog";
import { TopBarActions, TOP_BAR_BUTTON_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { bringInto, targetBlock } from "@/features/training-programs/lib/board-state";
import { BlocksEditor, takeAdded } from "@/features/workouts/components/blocks/BlocksEditor";
import { BlockTypeMenu } from "@/features/workouts/components/blocks/BlockTypeMenu";
import { freshKey } from "@/features/workouts/components/blocks/fresh-key";
import type { WorkoutProgram } from "@/features/workouts/lib/types";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { MAX_EXERCISES_PER_SESSION } from "@/lib/validations/training-session";
import { blockLetter, MAX_BLOCKS } from "@/lib/workouts/blocks";
import { addRows, allRows, newBlock, type BuilderBlock } from "@/lib/workouts/builder-blocks";
import {
  addWeek,
  clearDay,
  copyWeek,
  dayOf,
  duplicateWeek,
  hasRows,
  listedDays,
  MAX_PROGRAM_WEEKS,
  pasteDay,
  setDay,
  setWeekNote,
  weekOf,
  weeksIn,
  weeksText,
  type ProgramDraft,
  type WeekCopy,
} from "@/lib/workouts/program-draft";
import type { SessionTemplateSummary } from "@/types/session-template";
import type { SessionBuilderRow } from "@/types/training-session";
import { BalanceLine } from "./BalanceLine";
import { ClosedDay, OpenDay, type DayHead } from "./DayCard";
import { focusLibrary, LibraryPanel, type OwnKinds } from "./LibraryPanel";
import { LibrarySheet } from "./LibrarySheet";
import { WeekCard, type MenuAct } from "./WeekCard";
import type { StripDay } from "./WeekStripPicker";

/** What a day is on the page it is on: a date of a trainee's, or a numbered workout of a template. */
export interface DayFacts extends DayHead {
  strip: Pick<StripDay, "head" | "lines">;
  /** By the next game, whatever the coach chose. */
  byGame: string | null;
}

interface ProgramEditorProps {
  title: string;
  about: string;
  acts: readonly (readonly MenuAct[])[];
  /** Leads to other weeks where there is no program to hold them. */
  beside?: React.ReactNode;
  draft: ProgramDraft;
  onChange: (next: ProgramDraft | ((now: ProgramDraft) => ProgramDraft)) => void;
  date: string;
  onDate: (date: string) => void;
  /** The days of a week that are on the strip. */
  stripDays: (week: number) => readonly string[];
  factsOf: (date: string) => DayFacts;
  /** A template's workouts are on no date, so on no game either. */
  typed: boolean;
  /** Puts one more workout in every week of a template; null when it is full. */
  onMoreWorkouts?: (() => void) | null;
  own: OwnKinds | null;
  /** What the trainee did, in words, by row; and on exercises no longer there. */
  logs?: Readonly<Record<string, string>>;
  removedLogs?: readonly { id: string; name: string; line: string }[];
  /** The trainee's last workout before a day. */
  loadPrevious?: (date: string) => Promise<BuilderBlock[] | null>;
  /** The old grid programs, to take a week's exercises from. */
  grids: WorkoutProgram[];
  templates: SessionTemplateSummary[];
  saving: boolean;
  changed: boolean;
  onSave: () => void;
}

type Open = "library" | "template" | "grid" | "keep" | null;

/** Weeks, days and blocks of a program, for a trainee or for a template; the page around it holds the draft and saves it. */
export function ProgramEditor({
  title,
  about,
  acts,
  beside,
  draft,
  onChange,
  date,
  onDate,
  stripDays,
  factsOf,
  typed,
  onMoreWorkouts,
  own,
  logs = {},
  removedLogs = [],
  loadPrevious,
  grids,
  templates,
  saving,
  changed,
  onSave,
}: ProgramEditorProps) {
  const wide = useMediaQuery("(min-width: 1280px)");
  const [open, setOpen] = useState<Open>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const [copied, setCopied] = useState<{ from: string; blocks: BuilderBlock[] } | null>(null);

  const week = Math.max(Array.from({ length: weeksIn(draft) }, (_, i) => i).findIndex((i) => weekOf(draft, i).includes(date)), 0);
  const day = dayOf(draft, date);
  const facts = factsOf(date);
  const target = targetBlock(day.blocks, marked);
  const letter = blockLetter(day.blocks.findIndex((block) => block.key === target));
  const strip = stripDays(week);
  const listed = [...new Set([...listedDays(draft, week), date])].sort();
  const others = strip.filter((other) => !listed.includes(other));
  const sessionTemplates = templates.filter((template) => template.kind === "session");

  // From the draft of the moment: a block's "undo" may come after other days changed.
  const setBlocks = (blocks: BuilderBlock[]) => onChange((now) => setDay(now, date, { blocks }));

  const goTo = (next: string) => {
    setMarked(null);
    onDate(next);
  };
  const goToWeek = (next: number, from: ProgramDraft = draft) => goTo(listedDays(from, next)[0] ?? weekOf(from, next)[0]);

  const add = (row: SessionBuilderRow): boolean => {
    const result = addRows(day.blocks, target, [row]);
    takeAdded(result);
    if (result.dropped > 0) return false;
    // The next one goes to the same block, also when nobody had marked it.
    setMarked(target);
    setBlocks(result.blocks);
    return true;
  };

  const bringIn = (incoming: BuilderBlock[]) => setBlocks(takeAdded(bringInto(day, incoming, freshKey)));

  const bringPrevious = async () => {
    if (!loadPrevious) return;
    const blocks = await loadPrevious(date);
    if (blocks) bringIn(blocks);
  };

  /** A week copied into another: says what was kept, and shows the week it went to. */
  const takeWeek = ({ draft: next, copied: count, kept }: WeekCopy, into: number) => {
    onChange(next);
    goToWeek(into, next);
    const keptText = kept > 0 ? (kept === 1 ? "יום אחד כבר היה בנוי, ולא השתנה" : `${kept} ימים כבר היו בנויים, ולא השתנו`) : "";
    if (count === 0) toast.info(keptText || "אין מה להעתיק");
    else toast.success([count === 1 ? "הועתק אימון אחד" : `הועתקו ${count} אימונים`, keptText].filter(Boolean).join(". "));
  };

  const copyLabel = typed ? "העתקת היום" : "העתקת האימון";
  const dayActs: MenuAct[][] = [
    [{ icon: Copy, label: copyLabel, run: () => copyDay(), disabled: !hasRows(day) }],
    [
      { icon: LayoutTemplate, label: "ייבוא מתבנית של אימון", run: () => setOpen("template"), disabled: sessionTemplates.length === 0 },
      { icon: Grid3X3, label: "ייבוא מ\"תוכניות\"", run: () => setOpen("grid"), disabled: grids.length === 0 },
      ...(loadPrevious ? [{ icon: History, label: "ייבוא מהאימון הקודם", run: () => void bringPrevious() }] : []),
    ],
    [{ icon: BookmarkPlus, label: "שמירת האימון כתבנית", run: () => setOpen("keep"), disabled: !hasRows(day) }],
    [
      {
        icon: Trash2,
        label: facts.done ? "השחקן סיים את האימון, אי אפשר למחוק" : "מחיקת האימון",
        run: () => {
          onChange(clearDay(draft, date));
          toast("האימון ירד מהיום", { action: { label: "ביטול", onClick: () => onChange((now) => setDay(now, date, day)) } });
        },
        disabled: facts.done || !hasRows(day),
        danger: true,
      },
    ],
  ];

  function copyDay() {
    setCopied({ from: date, blocks: day.blocks });
    toast.success("היום הועתק. עוברים ליום אחר ולוחצים \"הדבקה כאן\"");
  }
  const paste = () => {
    if (!copied) return;
    const result = pasteDay(draft, copied.blocks, date, freshKey);
    if (result.dropped > 0) toast.error(`אפשר עד ${MAX_EXERCISES_PER_SESSION} תרגילים באימון. ${result.dropped} לא נוספו`);
    onChange(result.draft);
  };

  const saveButton = (className: string) => (
    <Button variant="brand" className={className} onClick={onSave} disabled={saving || !changed}>
      {saving && <Loader2 className="animate-spin" />}
      שמירה
    </Button>
  );

  return (
    <div className="space-y-3.5 pb-24 lg:pb-0">
      <TopBarActions>
        {changed && <span className="hidden text-[13.5px] text-muted-foreground lg:inline">יש שינויים שלא נשמרו</span>}
        {saveButton(`${TOP_BAR_BUTTON_CLASS} hidden px-7 lg:inline-flex`)}
      </TopBarActions>

      <div className="items-start gap-5 xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] 2xl:grid-cols-[minmax(0,1fr)_19.5rem]">
        <div className="min-w-0 space-y-3.5">
          <WeekCard
            title={title}
            about={about}
            acts={acts}
            week={week}
            weeks={draft.frame ? draft.frame.weeks : null}
            beside={beside}
            weekActs={{
              onWeek: goToWeek,
              onAdd:
                draft.frame && draft.frame.weeks < MAX_PROGRAM_WEEKS
                  ? () => {
                      const next = addWeek(draft);
                      onChange(next);
                      goToWeek(weeksIn(next) - 1, next);
                      toast.success(`התוכנית נמשכת עכשיו ${weeksText(weeksIn(next))}`);
                    }
                  : null,
              onDuplicate:
                weekOf(draft, week).some((one) => hasRows(draft.days[one])) && week + 1 < MAX_PROGRAM_WEEKS
                  ? () => takeWeek(duplicateWeek(draft, week, freshKey), week + 1)
                  : null,
              onCopyPrevious: weekOf(draft, week - 1).some((one) => hasRows(draft.days[one]))
                ? () => takeWeek(copyWeek(draft, week - 1, week, freshKey), week)
                : null,
              onNote: (note) => draft.frame && onChange({ ...draft, frame: setWeekNote(draft.frame, week, note) }),
            }}
            note={draft.frame?.weekNotes[week] ?? ""}
            days={strip.map((one) => {
              const { strip: words, title: label } = factsOf(one);
              return { date: one, label, built: hasRows(draft.days[one]), ...words };
            })}
            picked={date}
            onPick={goTo}
          />

          <BalanceLine blocks={weekOf(draft, week).flatMap((one) => draft.days[one]?.blocks ?? [])} />

          {listed.map((one) =>
            one === date ? (
              <OpenDay
                key={one}
                head={facts}
                blocks={day.blocks}
                label={typed ? day.label : undefined}
                byGame={facts.byGame}
                onLabel={(label) => onChange(setDay(draft, date, { label }))}
                copyLabel={copyLabel}
                onCopy={copyDay}
                onPaste={copied && copied.from !== date ? paste : null}
                acts={dayActs}
              >
                <BlocksEditor
                  // Its open row and half-chosen exercise belong to this day.
                  key={one}
                  blocks={day.blocks}
                  onChange={setBlocks}
                  logByRowKey={logs}
                  savedBlocks={templates.filter((template) => template.kind === "block")}
                  addInBar
                  library={{
                    target,
                    onTarget: setMarked,
                    onAdd: (key) => {
                      setMarked(key);
                      if (wide) focusLibrary();
                      else setOpen("library");
                    },
                  }}
                />
                {removedLogs.length > 0 && (
                  <div className="space-y-1 rounded-xl bg-chip px-3 py-2.5 text-[13px]">
                    <p className="font-bold">מה שהשחקן רשם על תרגילים שירדו מהאימון</p>
                    {removedLogs.map((log) => (
                      <p key={log.id} className="tabular-nums">
                        {log.name}: <span className="font-semibold text-done-ink">{log.line}</span>
                      </p>
                    ))}
                  </div>
                )}
              </OpenDay>
            ) : (
              <div key={one} className="max-lg:hidden">
                <ClosedDay head={factsOf(one)} blocks={draft.days[one]?.blocks ?? []} onOpen={() => goTo(one)} />
              </div>
            ),
          )}

          {typed && others.length > 0 && (
            <DropdownMenu dir="rtl">
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-10 rounded-xl max-lg:hidden">
                  <CalendarPlus />
                  אימון ביום נוסף
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="rounded-xl">
                {others.map((one) => (
                  <DropdownMenuItem key={one} className="min-h-10" onSelect={() => goTo(one)}>
                    {factsOf(one).title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {onMoreWorkouts && (
            <Button variant="ghost" className="h-11 rounded-xl lg:h-10" onClick={onMoreWorkouts}>
              <Plus />
              אימון נוסף בשבוע
            </Button>
          )}
        </div>

        {wide && (
          <aside
            aria-label="מאגר התרגילים"
            className="sticky top-[4.5rem] flex max-h-[calc(100dvh-5.5rem)] flex-col rounded-2xl border border-forest/10 bg-card p-4"
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-base font-extrabold">מאגר התרגילים</h2>
              <span className="text-[13px] text-muted-foreground">לבלוק {letter}</span>
            </div>
            <LibraryPanel letter={letter} inDay={new Set(allRows(day.blocks).map((row) => row.exerciseId))} own={own} onAdd={add} className="flex-1" />
          </aside>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-forest/10 bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] md:sticky md:-mx-4 lg:hidden">
        <BlockTypeMenu onPick={(type) => setBlocks([...day.blocks, newBlock(freshKey(), type)])}>
          <Button variant="outline" size="tap" className="h-12" disabled={day.blocks.length >= MAX_BLOCKS}>
            <Plus />
            בלוק
          </Button>
        </BlockTypeMenu>
        {saveButton("h-12 flex-1 rounded-xl")}
      </div>

      {open === "library" && !wide && (
        <LibrarySheet
          letter={letter}
          inDay={new Set(allRows(day.blocks).map((row) => row.exerciseId))}
          own={own}
          onAdd={add}
          onClose={() => setOpen(null)}
        />
      )}
      <CopyFromTemplateDialog open={open === "template"} onOpenChange={() => setOpen(null)} templates={sessionTemplates} onImport={bringIn} />
      <CopyFromProgramDialog
        open={open === "grid"}
        onOpenChange={() => setOpen(null)}
        programs={grids}
        onImport={(rows) => bringIn([newBlock(freshKey(), "regular", rows)])}
      />
      {open === "keep" && (
        <SaveAsTemplateDialog open onOpenChange={() => setOpen(null)} blocks={day.blocks} defaultName={`${title}, ${facts.title}`.slice(0, 100)} />
      )}
    </div>
  );
}
