"use client";

import Link from "next/link";
import { CalendarCheck, Check, ChevronLeft, Dumbbell, Plus } from "lucide-react";

import { PlaysUpMark } from "@/components/admin/schedule/PlaysUpMark";
import { slotSeats } from "@/lib/schedule/calendar-grid";
import type { DaySessionStatus } from "@/lib/schedule/day-session-status";
import { rosterName, shortBirthYear } from "@/lib/schedule/roster-name";
import { cn } from "@/lib/utils";
import { trainerNames } from "@/lib/utils/trainer-color";
import type { ScheduleSlot, SlotTrainee } from "@/types/schedule";
import { Seats, slotCardBorder, SlotTrainer } from "./SlotTrainer";

const CHIP_CLASS = "inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full px-3.5 text-sm";

/** The chip per name: what a trainer still owes this trainee, at a glance. */
const CHIP = {
  not_built: { className: "border border-forest bg-card font-bold hover:bg-chip/60", Icon: Plus },
  built: { className: "bg-chip font-medium hover:bg-chip/70", Icon: Dumbbell },
  completed: { className: "bg-done font-medium text-done-ink hover:bg-done/80", Icon: Check },
} as const;

interface DaySlotCardProps {
  slot: ScheduleSlot;
  /** Everyone on the hour is recorded away on this date, yet the board staffs them. */
  isTrainerAbsent: boolean;
  /** Opens the calendar's roster sheet for this slot. */
  onOpen: () => void;
  /** trainee id -> session status for this slot's date; absent = not built. */
  statuses: Record<string, DaySessionStatus>;
  /** False when the statuses could not be read, so no chip claims "לא נבנה". */
  statusesLoaded: boolean;
  /** The session builder for one trainee in this slot. */
  builderHrefFor: (traineeId: string) => string;
}

/**
 * One slot in the phone day list: the hour, who takes it, how full, and every
 * name on it with whether that trainee's session is built. A name goes
 * straight to the builder; the card's header opens the roster sheet, where
 * names are added and removed.
 *
 * The week grid keeps the narrower WeekSlotCard: at six columns the names do
 * not fit, and the day is where a roster is actually worked with.
 */
export function DaySlotCard({
  slot,
  isTrainerAbsent,
  onOpen,
  statuses,
  statusesLoaded,
  builderHrefFor,
}: DaySlotCardProps) {
  const active = slot.trainees.filter((t) => t.cancelled_at === null);
  const subtitle = slot.focus_he ?? slot.location_he;
  const time = slot.start_time.slice(0, 5);
  const seats = slotSeats(slot);

  return (
    <div className={cn("rounded-2xl border bg-card p-3.5", slotCardBorder(slot))}>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 w-full items-center gap-3.5 rounded-lg text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`רשימת המתאמנים, ${time}, ${trainerNames(slot.trainers) || "ללא מאמן"}, ${seats.label}`}
      >
        <span className="font-display text-3xl leading-none tracking-normal tabular-nums">{time}</span>
        <span className="flex min-w-0 flex-1 flex-col text-[15px] leading-snug">
          <SlotTrainer slot={slot} absent={isTrainerAbsent} />
          {subtitle && <span className="truncate text-[13px] text-muted-foreground">{subtitle}</span>}
        </span>
        <Seats seats={seats} className="shrink-0" />
        <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
      </button>

      {active.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {active.map((entry) => (
            <li key={entry.id} className="max-w-full">
              {entry.trainee_id ? (
                <TraineeChip
                  entry={entry}
                  status={statuses[entry.trainee_id]}
                  statusesLoaded={statusesLoaded}
                  href={builderHrefFor(entry.trainee_id)}
                />
              ) : (
                // A free-text name has no account, so there is no session to build for it.
                <span className={cn(CHIP_CLASS, "border border-dashed border-forest/40 text-muted-foreground")}>
                  {rosterName(entry)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TraineeChip({
  entry,
  status,
  statusesLoaded,
  href,
}: {
  entry: SlotTrainee;
  status: DaySessionStatus | undefined;
  statusesLoaded: boolean;
  href: string;
}) {
  const chip = CHIP[status?.status ?? "not_built"];
  const year = shortBirthYear(entry.birth_year);
  return (
    <Link
      href={href}
      className={cn(
        CHIP_CLASS,
        "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        statusesLoaded ? chip.className : "bg-muted text-muted-foreground",
      )}
      aria-label={status ? `עריכת האימון של ${entry.trainee_name}` : `בניית אימון עבור ${entry.trainee_name}`}
    >
      {statusesLoaded && <chip.Icon className="size-3.5 shrink-0" aria-hidden="true" />}
      {entry.source === "self" && (
        <CalendarCheck className="size-3.5 shrink-0" role="img" aria-label="נרשם בעצמו" />
      )}
      {/* The year sits outside the truncation, so a long name never hides it. */}
      <span className="truncate">{entry.trainee_name}</span>
      {year && <span className="shrink-0 tabular-nums">{year}</span>}
      {entry.plays_up && <PlaysUpMark />}
      {statusesLoaded && status?.status === "built" && status.exerciseCount > 0 && (
        <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
          {status.exerciseCount === 1 ? "תרגיל אחד" : `${status.exerciseCount} תרגילים`}
        </span>
      )}
    </Link>
  );
}
