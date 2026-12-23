"use client";

import { CalendarOff, LifeBuoy, UserPlus } from "lucide-react";

import { AbsenceActions } from "@/components/admin/schedule/AbsenceActions";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { onDutyTimeLabel } from "@/lib/utils/weekly-schedule";
import type { OnDuty, OnDutyBand } from "@/types/weekly-schedule";

const namesOf = (bands: readonly OnDutyBand[]) =>
  [...new Set(bands.flatMap((band) => band.trainers.map((t) => t.name)))].join(", ");

interface DayNotesProps {
  onDuty: OnDuty;
  /** One-off additions; left out where the day's own preview already shows them. */
  showExtras: boolean;
  /** Admins edit and delete an absence right here. */
  canEdit: boolean;
  trainers: TrainerOption[];
}

/**
 * What is unusual about a date and its slots cannot say: who is away, who may
 * help out, and what was arranged once. Reads only the derived staffing, never
 * the raw exception rows, so every screen agrees on what an absence means.
 */
export function DayNotes({ onDuty, showExtras, canEdit, trainers }: DayNotesProps) {
  const extras = showExtras ? onDuty.bands.filter((band) => band.source === "exception") : [];
  if (extras.length + onDuty.absences.length + onDuty.standby.length === 0) return null;

  return (
    <ul className="space-y-1 text-[13px] text-muted-foreground">
      {onDuty.absences.map((absence) => (
        <li key={absence.exceptionId} className="flex flex-wrap items-center">
          <span className="inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-xl bg-destructive/10 px-2.5 py-0.5 text-xs font-bold text-destructive">
            <CalendarOff className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {absence.trainerName} נעדר{absence.noteHe ? `, ${absence.noteHe}` : ""}
            </span>
          </span>
          {canEdit && <AbsenceActions absence={absence} date={onDuty.date} trainers={trainers} />}
        </li>
      ))}
      {onDuty.standby.length > 0 && (
        <li className="flex items-start gap-1.5">
          <LifeBuoy className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>חיזוק במידת הצורך: {namesOf(onDuty.standby)}</span>
        </li>
      )}
      {extras.map((extra) => (
        <li key={extra.id} className="flex items-start gap-1.5">
          <UserPlus className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {namesOf([extra])} · <bdi>{onDutyTimeLabel(extra)}</bdi>
            {extra.labelHe ? ` · ${extra.labelHe}` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}
