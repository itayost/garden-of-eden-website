"use client";

import { CalendarDays, Plus } from "lucide-react";

import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Button } from "@/components/ui/button";
import { isUnstaffedByAbsence } from "@/lib/schedule/calendar-grid";
import type { DaySessionStatus } from "@/lib/schedule/day-session-status";
import type { WeekDay } from "@/lib/utils/schedule-week";
import type { ScheduleSlot } from "@/types/schedule";
import { DaySlotCard } from "./DaySlotCard";

interface CalendarDayListProps {
  /** Null for an empty Saturday. */
  day: WeekDay | null;
  onOpenSlot: (slot: ScheduleSlot) => void;
  onAddSlot: () => void;
  /** This day's statuses, keyed by slot id and then by trainee id. */
  statuses: Record<string, Record<string, DaySessionStatus>>;
  /** The statuses query failed; no chip may claim "לא נבנה". */
  statusesLoaded: boolean;
  builderHrefFor: (slot: ScheduleSlot, traineeId: string) => string;
}

/** One day's slots on a phone, by hour. */
export function CalendarDayList({
  day,
  onOpenSlot,
  onAddSlot,
  statuses,
  statusesLoaded,
  builderHrefFor,
}: CalendarDayListProps) {
  if (!day || day.slots.length === 0) {
    return (
      <div className={`${LIST_CARD_CLASS} flex flex-col items-center gap-3 py-10 text-center`}>
        <span className="flex size-10 items-center justify-center rounded-xl bg-chip text-forest">
          <CalendarDays className="size-5" aria-hidden="true" />
        </span>
        <p className="text-muted-foreground">אין סלוטים ביום הזה</p>
        <Button variant="soft" size="tap" onClick={onAddSlot}>
          <Plus aria-hidden="true" />
          סלוט חדש
        </Button>
      </div>
    );
  }

  return (
    <ul className="grid items-start gap-3.5 sm:grid-cols-2">
      {[...day.slots]
        .sort((a, b) => a.start_time.localeCompare(b.start_time))
        .map((slot) => (
          <li key={slot.id}>
            <DaySlotCard
              slot={slot}
              isTrainerAbsent={isUnstaffedByAbsence(slot, day.onDuty)}
              onOpen={() => onOpenSlot(slot)}
              statuses={statuses[slot.id] ?? {}}
              statusesLoaded={statusesLoaded}
              builderHrefFor={(traineeId) => builderHrefFor(slot, traineeId)}
            />
          </li>
        ))}
    </ul>
  );
}
