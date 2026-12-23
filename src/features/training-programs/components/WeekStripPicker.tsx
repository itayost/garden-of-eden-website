import { cn } from "@/lib/utils";

/** One day of the open week, or one workout of a template's. */
export interface StripDay {
  date: string;
  /** "א׳", or a template's "1". */
  head: string;
  /** What is said under it, in order: the date, MD-3, the team's day. */
  lines: readonly string[];
  built: boolean;
  /** The whole name, for a screen reader. */
  label: string;
}

/** The week's days as buttons; a dot marks one with a workout, filled forest the one open. */
export function WeekStripPicker({ days, picked, onPick }: { days: readonly StripDay[]; picked: string; onPick: (date: string) => void }) {
  return (
    <ol className={cn("grid gap-1 lg:gap-2", days.length === 7 ? "grid-cols-7" : "auto-cols-[minmax(0,7rem)] grid-flow-col justify-start")}>
      {days.map((day) => {
        const open = day.date === picked;
        return (
          <li key={day.date}>
            <button
              type="button"
              aria-current={open ? "date" : undefined}
              aria-label={`${day.label}${day.built ? ", בנוי" : ""}`}
              onClick={() => onPick(day.date)}
              className={cn(
                "flex h-full min-h-20 w-full flex-col items-center gap-0.5 rounded-xl border px-0.5 pt-2 pb-2 text-center outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
                open ? "border-forest bg-forest text-brand-lime" : "border-forest/10 bg-card hover:bg-chip/50",
              )}
            >
              <span className="text-sm font-bold leading-tight">{day.head}</span>
              {day.lines.map((line) => (
                <span key={line} className={cn("text-[11px] leading-tight tabular-nums lg:text-[13px]", !open && "text-muted-foreground")}>
                  <bdi>{line}</bdi>
                </span>
              ))}
              <span aria-hidden="true" className={cn("mt-auto size-2 rounded-full", day.built && "bg-current")} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
