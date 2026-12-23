"use client";

import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { WeekDay } from "@/lib/utils/schedule-week";
import { WEEKDAY_LABELS } from "@/types/weekly-schedule";

interface DateStripProps {
  days: WeekDay[];
  selectedDate: string;
  onSelect: (date: string) => void;
}

/** The phone's day picker, Arbox style: one row, today and the selection marked. */
export function DateStrip({ days, selectedDate, onSelect }: DateStripProps) {
  return (
    <div role="group" aria-label="ימי השבוע" className="flex gap-1.5 overflow-x-auto">
      {days.map((day) => {
        const selected = day.date === selectedDate;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(day.date)}
            className={cn(
              "flex min-h-[62px] min-w-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "border-forest bg-forest text-brand-lime" : "border-forest/10 bg-card hover:bg-muted",
              !selected && day.isToday && "border-forest text-forest",
              !selected && day.isPast && "text-muted-foreground",
            )}
          >
            <span className="text-xs">{WEEKDAY_LABELS[day.weekday]}</span>
            <span className="font-display text-lg leading-none tracking-normal tabular-nums">{shortDate(day.date)}</span>
            {day.isToday && <span className="sr-only">(היום)</span>}
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                day.slots.length > 0 ? (selected ? "bg-brand-lime" : "bg-forest") : "bg-transparent",
              )}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
