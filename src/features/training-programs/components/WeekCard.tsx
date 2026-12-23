import { CopyPlus, Ellipsis, History, Plus, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MAX_WEEK_NOTE } from "@/lib/workouts/program-draft";
import { WeekStripPicker, type StripDay } from "./WeekStripPicker";

export interface MenuAct {
  icon?: LucideIcon;
  label: string;
  run: () => void;
  disabled?: boolean;
  danger?: boolean;
  /** Also a button of its own on a computer. */
  button?: boolean;
}

/** One "..." menu, its groups apart. */
export function ActsMenu({ label, groups, className }: { label: string; groups: readonly (readonly MenuAct[])[]; className?: string }) {
  const shown = groups.filter((group) => group.length > 0);
  if (shown.length === 0) return null;
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className={cn("size-11 rounded-xl lg:size-10", className)} aria-label={label}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-[calc(100vw-2rem)] rounded-xl">
        {shown.map((group, index) => (
          <div key={group[0].label} role="group">
            {index > 0 && <DropdownMenuSeparator />}
            {group.map((act) => (
              <DropdownMenuItem
                key={act.label}
                disabled={act.disabled}
                onSelect={act.run}
                className={cn("min-h-11 gap-3", act.danger && "text-destructive focus:text-destructive")}
              >
                {act.icon && <act.icon className={cn(act.danger && "text-destructive")} />}
                <span className="truncate">{act.label}</span>
              </DropdownMenuItem>
            ))}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface WeekActs {
  onWeek: (week: number) => void;
  /** Null when the program is as long as it can be. */
  onAdd: (() => void) | null;
  onDuplicate: (() => void) | null;
  onCopyPrevious: (() => void) | null;
  onNote: (note: string) => void;
}

interface WeekCardProps {
  title: string;
  about: string;
  /** What can be done with the whole program: buttons on a computer, "..." on a phone. */
  acts: readonly (readonly MenuAct[])[];
  week: number;
  /** Null for a week in no program: `beside` leads to the other weeks instead. */
  weeks: number | null;
  beside?: React.ReactNode;
  weekActs: WeekActs;
  note: string;
  days: readonly StripDay[];
  picked: string;
  onPick: (date: string) => void;
}

/** The top of the program screen: what it is, its weeks, and the days of the open one. */
export function WeekCard({ title, about, acts, week, weeks, beside, weekActs, note, days, picked, onPick }: WeekCardProps) {
  const ofWeek: MenuAct[] = [
    { icon: CopyPlus, label: "שכפול השבוע", run: () => weekActs.onDuplicate?.(), disabled: !weekActs.onDuplicate },
    { icon: History, label: "העתקה מהשבוע הקודם", run: () => weekActs.onCopyPrevious?.(), disabled: !weekActs.onCopyPrevious },
  ];
  const weekButtons = weeks === null ? ofWeek.slice(1) : ofWeek;
  const addWeek: MenuAct = { icon: Plus, label: "עוד שבוע", run: () => weekActs.onAdd?.(), disabled: !weekActs.onAdd };
  const buttons = acts.flat().filter((act) => act.button);
  const menuOnly = acts.map((group) => group.filter((act) => !act.button));

  return (
    <section aria-label="התוכנית" className="space-y-3 rounded-2xl border-forest/10 lg:border lg:bg-card lg:p-4">
      <div className="flex items-start justify-between gap-3 lg:items-center lg:border-b lg:border-forest/10 lg:pb-3.5">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold leading-snug lg:text-xl">{title}</h1>
          <p className="text-sm text-muted-foreground tabular-nums">{about}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {buttons.map((act) => (
            <Button key={act.label} variant="outline" className="hidden h-10 rounded-xl lg:inline-flex" onClick={act.run} disabled={act.disabled}>
              {act.icon && <act.icon />}
              {act.label}
            </Button>
          ))}
          <ActsMenu label="עוד פעולות על התוכנית" groups={menuOnly} className="hidden lg:inline-flex" />
          <ActsMenu label="עוד פעולות" groups={[weeks === null ? weekButtons : [addWeek, ...weekButtons], ...acts]} className="lg:hidden" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {weeks === null ? (
          beside
        ) : (
          <nav aria-label="שבועות התוכנית" className="-mx-4 flex min-w-0 gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
            {Array.from({ length: weeks }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-current={index === week ? "true" : undefined}
                onClick={() => weekActs.onWeek(index)}
                className={cn(
                  "h-11 shrink-0 rounded-xl px-3.5 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring lg:h-10",
                  index === week ? "bg-forest font-bold text-brand-lime" : "hover:bg-chip",
                )}
              >
                שבוע {index + 1}
              </button>
            ))}
            <Button variant="ghost" className="hidden h-10 rounded-xl lg:inline-flex" onClick={addWeek.run} disabled={addWeek.disabled} aria-label="הוספת שבוע">
              <Plus />
              שבוע
            </Button>
          </nav>
        )}
        <div className="ms-auto hidden gap-2 lg:flex">
          {weekButtons.map((act) => (
            <Button key={act.label} variant="outline" className="h-10 rounded-xl" onClick={act.run} disabled={act.disabled}>
              {act.icon && <act.icon />}
              {act.label}
            </Button>
          ))}
        </div>
      </div>

      <WeekStripPicker days={days} picked={picked} onPick={onPick} />

      {weeks !== null && (
        <Textarea
          rows={1}
          value={note}
          maxLength={MAX_WEEK_NOTE}
          placeholder="הערה לשבוע הזה, לצוות בלבד"
          aria-label={`הערה לשבוע ${week + 1}, לצוות בלבד`}
          onChange={(event) => weekActs.onNote(event.target.value.replace(/\n/g, " "))}
          className="min-h-11 resize-none rounded-xl bg-card py-2.5 lg:min-h-10 lg:py-2"
        />
      )}
    </section>
  );
}
