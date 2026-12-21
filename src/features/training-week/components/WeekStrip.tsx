import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

import { WEEK_ACTIVITY_OPTIONS, WEEK_DAYS_HE } from "../../../../content/online-intake";
import { cn } from "@/lib/utils";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { weekDaySummaries, type WeekSessionLite } from "@/lib/schedule/training-week";
import { WEEKDAY_LETTERS } from "@/lib/utils/weekly-schedule";
import type { WeekContext } from "../lib/context";

const teamLabel = (what: string) => WEEK_ACTIVITY_OPTIONS.find((o) => o.value === what)?.label ?? null;

interface WeekStripProps {
  /** The day shown; the strip is its week. */
  selected: string;
  today: string;
  /** The week's sessions (any of them; only their days and done marks count). */
  sessions: readonly WeekSessionLite[];
  context: WeekContext;
  /** Where a day (or the first day of another week) leads: the page's own ?date=. */
  hrefFor: (date: string) => string;
}

/**
 * The training week, Sunday to Saturday (online track, stage 3), on the
 * player's workout page and above the coach's session builder: each day's
 * built and finished workouts, the team's usual day from the intake and the
 * days around the next game, in grey beside them. A server component: every
 * day is a link to the same page on that date.
 */
export function WeekStrip({ selected, today, sessions, context, hrefFor }: WeekStripProps) {
  const days = weekDaySummaries(selected, sessions, context.teamWeek, context.game?.date ?? null);
  const first = days[0].date;
  const gameIndex = days.findIndex((d) => d.matchDay === "MD");
  return (
    <nav aria-label="ימי השבוע" className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <Link href={hrefFor(addDays(first, -7))} className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground">
          <ChevronRight className="h-4 w-4" />
          שבוע קודם
        </Link>
        <span className="font-semibold tabular-nums">
          {shortDate(first)} עד {shortDate(days[6].date)}
        </span>
        <Link href={hrefFor(addDays(first, 7))} className="inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground">
          שבוע הבא
          <ChevronLeft className="h-4 w-4" />
        </Link>
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {days.map((day, i) => {
          const done = day.built > 0 && day.completed === day.built;
          const team = day.team ? teamLabel(day.team.what) : null;
          return (
            <li key={day.date}>
              <Link
                href={hrefFor(day.date)}
                aria-current={day.date === selected ? "date" : undefined}
                aria-label={`${WEEK_DAYS_HE[i]} ${shortDate(day.date)}${day.built > 0 ? `, ${day.built} אימונים` : ""}${team ? `, קבוצה: ${team}` : ""}`}
                className={cn(
                  "flex min-h-20 flex-col items-center gap-0.5 rounded-xl border border-forest/10 bg-card px-0.5 py-1.5 text-center text-forest transition-colors hover:bg-forest/5",
                  day.date === selected && "border-forest bg-chip ring-2 ring-forest/20",
                  day.date === today && "font-bold",
                )}
              >
                <span className="text-xs text-muted-foreground">{WEEKDAY_LETTERS[i]}</span>
                <span className="text-sm tabular-nums">{shortDate(day.date)}</span>
                {done ? (
                  <Check className="h-4 w-4 text-done-ink" strokeWidth={3} aria-hidden="true" />
                ) : day.built > 0 ? (
                  <span className="mt-1 h-2 w-2 rounded-full bg-forest" aria-hidden="true" />
                ) : (
                  <span className="mt-1 h-2 w-2" aria-hidden="true" />
                )}
                {team && <span className="text-[10px] leading-tight text-muted-foreground">{team}</span>}
                {day.matchDay && <span className="text-[10px] font-semibold leading-tight text-muted-foreground">{day.matchDay}</span>}
              </Link>
            </li>
          );
        })}
      </ol>
      {context.game && gameIndex >= 0 && (
        <p className="text-xs text-muted-foreground">
          משחק נגד {context.game.opponent} ביום {WEEK_DAYS_HE[gameIndex]}
        </p>
      )}
    </nav>
  );
}
