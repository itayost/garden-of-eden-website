import { ChevronDown, ClipboardPaste, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DAY_LABELS } from "@/lib/schedule/training-week";
import { cn } from "@/lib/utils";
import { allRows, type BuilderBlock } from "@/lib/workouts/builder-blocks";
import { daySummary } from "@/lib/workouts/program-draft";
import { ActsMenu, type MenuAct } from "./WeekCard";

const BY_GAME = "game";

export interface DayHead {
  date: string;
  /** "יום ראשון, 27.12", or "אימון 1". */
  title: string;
  /** The day's type on the strip, chosen or by the game. */
  type: string | null;
  /** What the team does that day. */
  team: string | null;
  done: boolean;
}

/** A day of the week that is not open: one line, a tap opens it. */
export function ClosedDay({ head, blocks, onOpen }: { head: DayHead; blocks: readonly BuilderBlock[]; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-2xl border border-forest/10 bg-card px-4 py-3.5 text-start outline-none transition-colors hover:bg-chip/40 focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{head.title}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {allRows(blocks).length > 0 ? daySummary(blocks) : "עוד לא נבנה אימון"}
        </span>
      </span>
      {head.done && <DoneChip />}
      {head.type && (
        <bdi className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-bold tabular-nums">{head.type}</bdi>
      )}
      <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
    </button>
  );
}

const DoneChip = () => <span className="rounded-full bg-done px-2.5 py-0.5 text-xs font-bold text-done-ink">הושלם</span>;

/** "5 תרגילים, 3 בלוקים". */
function sizeText(blocks: readonly BuilderBlock[]): string {
  const rows = allRows(blocks).length;
  if (rows === 0) return "עוד לא נבנה אימון";
  const full = blocks.filter((block) => block.rows.length > 0).length;
  return `${rows === 1 ? "תרגיל אחד" : `${rows} תרגילים`}, ${full === 1 ? "בלוק אחד" : `${full} בלוקים`}`;
}

interface OpenDayProps {
  head: DayHead;
  blocks: readonly BuilderBlock[];
  /** The type the coach chose, null for "as the next game says"; undefined where days have no type. */
  label?: string | null;
  byGame?: string | null;
  onLabel: (label: string | null) => void;
  copyLabel: string;
  onCopy: () => void;
  /** Null while no other day was copied. */
  onPaste: (() => void) | null;
  acts: readonly (readonly MenuAct[])[];
  children: React.ReactNode;
}

/** The day being built. */
export function OpenDay({ head, blocks, label, byGame, onLabel, copyLabel, onCopy, onPaste, acts, children }: OpenDayProps) {
  const built = allRows(blocks).length > 0;
  return (
    <section aria-label={head.title} className="space-y-3 rounded-2xl border-forest/10 lg:border lg:bg-card lg:p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className={cn("min-w-0 flex-1", label !== undefined && "max-sm:basis-full")}>
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-extrabold leading-snug">
            {head.title}
            {head.done && <DoneChip />}
          </h2>
          <p className="text-sm text-muted-foreground">{[sizeText(blocks), head.team && `בקבוצה: ${head.team}`].filter(Boolean).join(" · ")}</p>
        </div>
        {label !== undefined && (
          <Select dir="rtl" value={label ?? BY_GAME} onValueChange={(value) => onLabel(value === BY_GAME ? null : value)}>
            <SelectTrigger aria-label="סוג היום ביחס למשחק" className="rounded-xl data-[size=default]:h-11 lg:data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={BY_GAME}>{byGame ? <>לפי המשחק: <bdi>{byGame}</bdi></> : "בלי סוג יום"}</SelectItem>
              {DAY_LABELS.map((key) => (
                <SelectItem key={key} value={key}>
                  <bdi>{key}</bdi>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {onPaste && (
          <Button variant="outline" className="h-11 rounded-xl lg:h-10" onClick={onPaste}>
            <ClipboardPaste />
            הדבקה כאן
          </Button>
        )}
        <Button variant="outline" className="h-10 rounded-xl max-lg:hidden" onClick={onCopy} disabled={!built}>
          <Copy />
          {copyLabel}
        </Button>
        <ActsMenu label={`עוד פעולות על ${head.title}`} groups={acts} />
      </div>
      {children}
    </section>
  );
}
