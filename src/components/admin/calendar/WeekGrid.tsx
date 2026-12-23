"use client";

import { useState } from "react";
import { CalendarOff, Hammer, Plus } from "lucide-react";

import { BuildDayDialog } from "@/components/admin/schedule/BuildDayDialog";
import { Button } from "@/components/ui/button";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { dutyHours, dutyPeople, hourRows, isUnstaffedByAbsence } from "@/lib/schedule/calendar-grid";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { WeekDay } from "@/lib/utils/schedule-week";
import type { ScheduleSlot } from "@/types/schedule";
import type { OnDutyBand } from "@/types/weekly-schedule";
import { WEEKDAY_LABELS } from "@/types/weekly-schedule";
import { DayNotes } from "./DayNotes";
import { TrainerDot } from "./SlotTrainer";
import { WeekSlotCard } from "./WeekSlotCard";

interface WeekGridProps {
  /** Sunday to Friday, and Saturday only when it holds something. */
  days: WeekDay[];
  selectedDate: string;
  /** Building a day and writing exceptions are admin decisions. */
  isAdmin: boolean;
  /** The standing template failed to load; do not claim a day has no staffing. */
  templateFailed: boolean;
  trainers: TrainerOption[];
  onSelectDay: (date: string) => void;
  onAddSlot: (day: WeekDay) => void;
  onOpenSlot: (slot: ScheduleSlot) => void;
  onAddException: (day: WeekDay) => void;
}

/** The week on a computer: a column a day, a row an hour, and under each day what can be done to it. */
export function WeekGrid({
  days,
  selectedDate,
  isAdmin,
  templateFailed,
  trainers,
  onSelectDay,
  onAddSlot,
  onOpenSlot,
  onAddException,
}: WeekGridProps) {
  const rows = hourRows(days);
  const columns = { gridTemplateColumns: `3.25rem repeat(${days.length}, minmax(0, 1fr))` };
  const rowClass = "grid gap-x-2 xl:gap-x-2.5";
  const cellClass = "min-w-0 border-t border-forest/15 py-2";

  return (
    <div>
      <div className={cn(rowClass, "pb-0")} style={columns}>
        <span />
        {days.map((day) => (
          <DayHead
            key={day.date}
            day={day}
            selected={day.date === selectedDate}
            templateFailed={templateFailed}
            onSelect={() => onSelectDay(day.date)}
          />
        ))}
      </div>

      {rows.map((row) => (
        <section key={row.time} aria-label={row.time} className={rowClass} style={columns}>
          <h3 className={cn(cellClass, "pt-3 font-display text-[22px] leading-none tracking-normal tabular-nums")}>
            {row.time}
          </h3>
          {row.cells.map((cell, i) => (
            <div
              key={cell.date}
              role="group"
              aria-label={`${WEEKDAY_LABELS[days[i].weekday]} ${shortDate(cell.date)}`}
              className={cn(cellClass, "space-y-2")}
            >
              {cell.slots.map((slot) => (
                <WeekSlotCard
                  key={slot.id}
                  slot={slot}
                  isTrainerAbsent={isUnstaffedByAbsence(slot, days[i].onDuty)}
                  onOpen={() => onOpenSlot(slot)}
                />
              ))}
              {cell.bands.map((band) => (
                <TemplateCard key={band.id} band={band} />
              ))}
            </div>
          ))}
        </section>
      ))}

      <div className={rowClass} style={columns}>
        <span className={cellClass} />
        {days.map((day) => (
          <div key={day.date} className={cn(cellClass, "space-y-1")}>
            <DayNotes onDuty={day.onDuty} showExtras={day.isBuilt} canEdit={isAdmin} trainers={trainers} />
            {isAdmin && !templateFailed && day.unbuiltBands.length > 0 && <BuildDay day={day} />}
            <div className="flex flex-wrap">
              <DayButton onClick={() => onAddSlot(day)} label={`סלוט חדש, ${WEEKDAY_LABELS[day.weekday]}`}>
                <Plus aria-hidden="true" />
                סלוט
              </DayButton>
              {isAdmin && (
                <DayButton onClick={() => onAddException(day)} label={`חריגה, ${WEEKDAY_LABELS[day.weekday]}`}>
                  <CalendarOff aria-hidden="true" />
                  חריגה
                </DayButton>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The day's name and who works it; a click makes it the day the top bar's buttons act on. */
function DayHead({
  day,
  selected,
  templateFailed,
  onSelect,
}: {
  day: WeekDay;
  selected: boolean;
  templateFailed: boolean;
  onSelect: () => void;
}) {
  const people = dutyPeople(day.onDuty);
  return (
    <h2 className="min-w-0 pb-2">
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "flex h-full w-full flex-col gap-0.5 rounded-2xl border px-3 py-2 text-start text-[13px] font-normal outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
          day.isToday ? "border-forest bg-forest text-cream" : "border-forest/10 bg-chip/60 hover:bg-chip",
          day.isPast && "text-muted-foreground",
          selected && !day.isToday && "bg-card ring-2 ring-inset ring-forest hover:bg-card",
          selected && day.isToday && "ring-2 ring-forest ring-offset-2 ring-offset-background",
        )}
      >
        <span className="flex w-full flex-wrap items-baseline justify-between gap-x-2">
          <span className={cn("text-[15px] font-bold", day.isToday && "text-brand-lime")}>
            {WEEKDAY_LABELS[day.weekday]}
            {day.isToday && <span className="ms-1.5 text-xs font-medium">היום</span>}
          </span>
          <span
            className={cn("font-display text-xl leading-tight tracking-normal", day.isToday && "text-brand-lime")}
          >
            {shortDate(day.date)}
          </span>
        </span>
        {templateFailed ? (
          <span>לא ניתן לטעון את התבנית</span>
        ) : (
          <>
            <span className="line-clamp-2">{people.map((p) => p.name).join(", ") || "אין שיבוץ"}</span>
            {people.length > 0 && <span className="tabular-nums">{dutyHours(day.onDuty)}</span>}
          </>
        )}
      </button>
    </h2>
  );
}

/** What the standing week puts here on a day nobody built: dashed, since it is not on the board yet. */
function TemplateCard({ band }: { band: OnDutyBand }) {
  return (
    <div className="space-y-0.5 rounded-xl border border-dashed border-forest/30 px-3 py-2.5 text-[13px] text-muted-foreground">
      <p>מהתבנית</p>
      <p className="flex items-center gap-2 text-sm text-foreground">
        <TrainerDot id={band.trainers[0]?.id ?? null} />
        <span className="min-w-0 truncate font-bold">{band.trainers.map((t) => t.name).join(", ")}</span>
      </p>
      {band.labelHe && <p className="truncate">{band.labelHe}</p>}
      {band.locationHe && <p className="truncate">{band.locationHe}</p>}
    </div>
  );
}

function BuildDay({ day }: { day: WeekDay }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        className="h-10 w-full gap-1.5 rounded-xl px-2 text-[13px] font-bold"
        onClick={() => setOpen(true)}
      >
        <Hammer aria-hidden="true" />
        בנה מהתבנית
      </Button>
      <BuildDayDialog
        open={open}
        onOpenChange={setOpen}
        targetDate={day.date}
        bandCount={day.unbuiltBands.length}
      />
    </>
  );
}

function DayButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button variant="ghost" className="h-9 gap-1.5 px-2 text-[13px] has-[>svg]:px-2" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  );
}
