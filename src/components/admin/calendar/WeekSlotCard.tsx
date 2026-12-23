"use client";

import { slotSeats } from "@/lib/schedule/calendar-grid";
import { cn } from "@/lib/utils";
import { trainerNames } from "@/lib/utils/trainer-color";
import type { ScheduleSlot } from "@/types/schedule";
import { Seats, slotCardBorder, SlotTrainer } from "./SlotTrainer";

interface WeekSlotCardProps {
  slot: ScheduleSlot;
  /** Everyone on the hour is recorded away on this date, yet the board staffs them. */
  isTrainerAbsent: boolean;
  /** Opens the calendar's roster sheet for this slot. */
  onOpen: () => void;
}

/**
 * One slot in the week grid. The hour is the row's, so the card says who takes
 * it, what it is and how full. Tapping it opens the roster sheet, where names
 * are added and removed and the slot is edited or deleted. It carries no
 * session status; building sessions is the בניית אימונים screen.
 */
export function WeekSlotCard({ slot, isTrainerAbsent, onOpen }: WeekSlotCardProps) {
  const subtitle = slot.focus_he ?? slot.location_he;
  const seats = slotSeats(slot);
  const label = [
    slot.start_time.slice(0, 5),
    trainerNames(slot.trainers) || "ללא מאמן",
    subtitle,
    seats.label,
    isTrainerAbsent ? "המאמן רשום כנעדר" : null,
  ];

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full flex-col gap-0.5 rounded-xl border bg-card px-3 py-2.5 text-start text-sm transition-colors",
        "hover:border-forest/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        slotCardBorder(slot),
      )}
      aria-label={`רשימת המתאמנים, ${label.filter(Boolean).join(", ")}`}
    >
      <SlotTrainer slot={slot} absent={isTrainerAbsent} />
      {subtitle && <span className="truncate text-[13px] text-muted-foreground">{subtitle}</span>}
      <Seats seats={seats} />
    </button>
  );
}
