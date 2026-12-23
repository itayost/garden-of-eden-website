import { CalendarOff, TriangleAlert } from "lucide-react";

import type { SlotSeats } from "@/lib/schedule/calendar-grid";
import { cn } from "@/lib/utils";
import { firstTrainerId, trainerColor, trainerNames } from "@/lib/utils/trainer-color";
import type { ScheduleSlot } from "@/types/schedule";

interface SlotTrainerProps {
  slot: ScheduleSlot;
  /** Everyone on the hour is recorded away on this date, yet the board staffs them. */
  absent: boolean;
}

/** Who takes the hour: the trainer's dot and name, or the amber "nobody does". */
export function SlotTrainer({ slot, absent }: SlotTrainerProps) {
  const names = trainerNames(slot.trainers);
  if (!names) {
    return (
      <span className="inline-flex h-6 w-fit items-center gap-1 whitespace-nowrap rounded-full bg-attention-chip px-2 text-xs font-bold text-attention-ink">
        <TriangleAlert className="size-3.5" aria-hidden="true" />
        ללא מאמן
      </span>
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TrainerDot id={firstTrainerId(slot.trainers)} />
      <span className="truncate font-bold">{names}</span>
      {absent && (
        <CalendarOff
          className="size-4 shrink-0 text-destructive"
          role="img"
          aria-label="המאמן רשום כנעדר בתאריך הזה"
        />
      )}
    </span>
  );
}

export function TrainerDot({ id }: { id: string | null }) {
  return <span className={cn("size-2 shrink-0 rounded-full", trainerColor(id).dot)} aria-hidden="true" />;
}

const SEATS_CLASS: Record<SlotSeats["state"], string> = {
  open: "text-muted-foreground",
  full: "font-bold",
  over: "font-bold text-destructive",
};

export function Seats({ seats, className }: { seats: SlotSeats; className?: string }) {
  return <span className={cn("text-[13px] tabular-nums", SEATS_CLASS[seats.state], className)}>{seats.label}</span>;
}

/** An hour nobody takes keeps the amber edge around its whole card. */
export const slotCardBorder = (slot: ScheduleSlot) =>
  slot.trainers.length === 0 ? "border-attention-border" : "border-forest/10";
