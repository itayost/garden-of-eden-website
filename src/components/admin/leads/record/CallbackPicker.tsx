"use client";

import { useId, useState } from "react";
import { AlarmClock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { CALLBACK_MAX_DAYS, CALLBACK_NOTE_MAX, callbackDays, type CallbackInput } from "@/lib/leads/callback";
import { addDays } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { cn } from "@/lib/utils";

/** The box around a reminder, open or being asked for. */
export const CALLBACK_BOX_CLASS = "space-y-3 rounded-xl border border-attention-border bg-attention p-3.5";

const FIELD_CLASS = "h-11 rounded-xl";

/** The Lead owner when their account is in use: whose dashboard the reminder goes to. */
export function callbackOwnerName(assignedId: string | null, trainers: readonly TrainerOption[]): string | null {
  return trainers.find((trainer) => trainer.id === assignedId)?.full_name ?? null;
}

export function callbackOwnerNote(assignedId: string | null, trainers: readonly TrainerOption[]): string {
  const owner = callbackOwnerName(assignedId, trainers);
  return owner
    ? `תופיע בדשבורד של ${owner}, המאמן שאחראי על הליד.`
    : "תופיע בדשבורד שלך, כי אין לליד מאמן אחראי פעיל.";
}

interface CallbackPickerProps {
  title: string;
  value: CallbackInput | null;
  onChange: (value: CallbackInput | null) => void;
  withNote?: boolean;
  /** Offers to take the day back. */
  clearable?: boolean;
}

/** When to call the lead back: the nearest days in one tap, any other by date, and an hour if one was named. */
export function CallbackPicker({ title, value, onChange, withNote = false, clearable = false }: CallbackPickerProps) {
  const id = useId();
  const today = israelToday();
  const days = callbackDays(today);
  const [other, setOther] = useState(false);
  const byDate = other || (value !== null && !days.some((day) => day.date === value.on));

  const pickDay = (on: string) => onChange({ on, time: value?.time ?? null, note: value?.note ?? null });

  return (
    <div role="group" aria-labelledby={`${id}-title`} className="space-y-3">
      <h3 id={`${id}-title`} className="flex items-center gap-2 text-[15px] font-bold">
        <AlarmClock className="size-[18px]" aria-hidden="true" />
        {title}
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {days.map((day) => (
          <DayButton
            key={day.date}
            picked={!byDate && value?.on === day.date}
            onClick={() => {
              setOther(false);
              pickDay(day.date);
            }}
          >
            {day.label}
          </DayButton>
        ))}
        <DayButton picked={byDate} onClick={() => setOther(true)}>
          תאריך אחר
        </DayButton>
      </div>
      {byDate && (
        <div className="space-y-1">
          <Label htmlFor={`${id}-on`} className="text-xs">
            תאריך
          </Label>
          <Input
            id={`${id}-on`}
            type="date"
            min={today}
            max={addDays(today, CALLBACK_MAX_DAYS)}
            value={value?.on ?? ""}
            onChange={(event) => (event.target.value ? pickDay(event.target.value) : onChange(null))}
            className={cn(FIELD_CLASS, "w-full")}
          />
        </div>
      )}
      {value && (
        <div className="flex items-end gap-2.5">
          <div className="w-32 shrink-0 space-y-1">
            <Label htmlFor={`${id}-time`} className="text-xs">
              שעה (לא חובה)
            </Label>
            <Input
              id={`${id}-time`}
              type="time"
              value={value.time ?? ""}
              onChange={(event) => onChange({ ...value, time: event.target.value || null })}
              className={FIELD_CLASS}
            />
          </div>
          {withNote && (
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor={`${id}-note`} className="text-xs">
                מה לזכור (לא חובה)
              </Label>
              <Input
                id={`${id}-note`}
                maxLength={CALLBACK_NOTE_MAX}
                value={value.note ?? ""}
                onChange={(event) => onChange({ ...value, note: event.target.value || null })}
                className={FIELD_CLASS}
              />
            </div>
          )}
        </div>
      )}
      {clearable && value && (
        <button
          type="button"
          onClick={() => {
            setOther(false);
            onChange(null);
          }}
          className="-my-2 inline-flex min-h-11 items-center text-[13.5px] font-semibold underline-offset-4 hover:underline"
        >
          בלי תזכורת
        </button>
      )}
    </div>
  );
}

function DayButton({
  picked,
  onClick,
  children,
}: {
  picked: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={picked}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 flex-auto items-center justify-center whitespace-nowrap rounded-xl px-2.5 text-sm outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring lg:h-10",
        picked ? "bg-chip font-bold ring-2 ring-forest" : "bg-card font-medium ring-1 ring-forest/15 hover:bg-chip/50",
      )}
    >
      {children}
    </button>
  );
}
