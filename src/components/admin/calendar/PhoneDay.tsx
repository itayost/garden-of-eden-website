"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { dutyHours, dutyPeople } from "@/lib/schedule/calendar-grid";
import type { WeekDay } from "@/lib/utils/schedule-week";
import { DayNotes } from "./DayNotes";
import { TrainerDot } from "./SlotTrainer";

interface PhoneDutyProps {
  day: WeekDay | null;
  templateFailed: boolean;
  isAdmin: boolean;
  trainers: TrainerOption[];
  /** The day's "..." menu. */
  menu: React.ReactNode;
}

/** Above the phone's day: who works it and what is unusual, with the safety protocol and the day's menu beside. */
export function PhoneDuty({ day, templateFailed, isAdmin, trainers, menu }: PhoneDutyProps) {
  const people = day && !templateFailed ? dutyPeople(day.onDuty) : [];
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 text-sm">
          {templateFailed ? (
            <p className="text-muted-foreground">לא ניתן לטעון את התבנית השבועית</p>
          ) : (
            <p className="tabular-nums text-muted-foreground">
              {day && people.length > 0 ? `על המשמרת, ${dutyHours(day.onDuty)}` : "אין שיבוץ ליום הזה"}
            </p>
          )}
          {people.length > 0 && (
            <ul className="flex flex-wrap gap-x-4">
              {people.map((person) => (
                <li key={person.id ?? person.name} className="flex items-center gap-1.5 font-bold">
                  <TrainerDot id={person.id} />
                  {person.name}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button asChild variant="outline" className="size-11 rounded-xl px-0 has-[>svg]:px-0">
          <Link href="/admin/safety" aria-label="נוהל בטיחות וחירום">
            <ShieldAlert className="text-destructive" aria-hidden="true" />
          </Link>
        </Button>
        {menu}
      </div>
      {day && !templateFailed && <DayNotes onDuty={day.onDuty} showExtras canEdit={isAdmin} trainers={trainers} />}
    </div>
  );
}
