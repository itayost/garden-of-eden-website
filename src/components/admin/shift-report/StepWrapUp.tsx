"use client";

import { useRef, type KeyboardEvent } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { Check } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  EXCEPTION_KINDS,
  EXCEPTION_LABELS,
  type ExceptionEntry,
  type ExceptionKind,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import { ChipToggle } from "./ChipToggle";

interface StepWrapUpProps {
  form: UseFormReturn<ShiftReportFormData>;
  names: ReadonlyMap<string, string>;
}

const TEXT_PLACEHOLDER: Record<ExceptionKind, string> = {
  injury: "מה קרה, ואיפה כואב",
  discipline: "מה קרה",
  mood: "מה ראית",
  parents: "מי היה ומה רצה",
};

const YES_NO = [false, true] as const;

/** A two-option radio group that starts unanswered. Arrow keys move between the options. */
function YesNo({
  value,
  onChange,
  labelledBy,
}: {
  value: boolean | null;
  onChange: (v: boolean) => void;
  labelledBy: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const other = 1 - index;
    onChange(YES_NO[other]);
    refs.current[other]?.focus();
  };

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-2 overflow-hidden rounded-lg border">
      {YES_NO.map((option, i) => (
        <button
          key={String(option)}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={value === option}
          tabIndex={value === option || (value === null && i === 0) ? 0 : -1}
          onClick={() => onChange(option)}
          onKeyDown={(e) => onKeyDown(e, i)}
          className={cn(
            "min-h-11 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            value === option ? "bg-primary font-semibold text-primary-foreground" : "bg-card hover:bg-muted",
          )}
        >
          {option ? "כן" : "לא"}
        </button>
      ))}
    </div>
  );
}

function ExceptionBlock({
  form,
  kind,
  pickedIds,
  names,
}: {
  form: UseFormReturn<ShiftReportFormData>;
  kind: ExceptionKind;
  pickedIds: string[];
  names: ReadonlyMap<string, string>;
}) {
  const entry = useWatch({ control: form.control, name: `exceptions.${kind}` }) as ExceptionEntry;
  const textId = `exception-${kind}`;
  const toggle = (id: string) =>
    form.setValue(
      `exceptions.${kind}.traineeIds`,
      entry.traineeIds.includes(id) ? entry.traineeIds.filter((t) => t !== id) : [...entry.traineeIds, id],
      { shouldDirty: true },
    );

  return (
    <div className="space-y-2 rounded-xl border bg-card p-3">
      <p className="text-sm font-semibold">{EXCEPTION_LABELS[kind]}</p>
      {kind !== "parents" && (
        <div className="flex flex-wrap gap-1.5">
          {pickedIds.length === 0 ? (
            <p className="text-sm text-muted-foreground">אין מתאמנים בדוח. אפשר להוסיף אותם בשלב הראשון.</p>
          ) : (
            pickedIds.map((id) => (
              <ChipToggle key={id} size="sm" pressed={entry.traineeIds.includes(id)} onToggle={() => toggle(id)}>
                {names.get(id) ?? "מתאמן"}
              </ChipToggle>
            ))
          )}
        </div>
      )}
      <label htmlFor={textId} className="sr-only">
        פרטים על {EXCEPTION_LABELS[kind]}
      </label>
      <Textarea
        id={textId}
        rows={2}
        value={entry.text}
        placeholder={TEXT_PLACEHOLDER[kind]}
        onChange={(e) => form.setValue(`exceptions.${kind}.text`, e.target.value, { shouldDirty: true })}
      />
    </div>
  );
}

/** Step 2: one question for anything the staff must know, the facility, and the coach's notes. */
export function StepWrapUp({ form, names }: StepWrapUpProps) {
  const pickedIds = (useWatch({ control: form.control, name: "trainee_ids" }) as string[]) ?? [];
  const hasExceptions = useWatch({ control: form.control, name: "has_exceptions" }) as boolean | null;
  const kinds = (useWatch({ control: form.control, name: "exception_kinds" }) as ExceptionKind[]) ?? [];
  const facilityOk = useWatch({ control: form.control, name: "facility_ok" }) as boolean;
  const facilityProblem = (useWatch({ control: form.control, name: "facility_problem" }) as string) ?? "";
  const notes = (useWatch({ control: form.control, name: "trainer_notes" }) as string) ?? "";

  const toggleKind = (kind: ExceptionKind) =>
    form.setValue(
      "exception_kinds",
      kinds.includes(kind) ? kinds.filter((k) => k !== kind) : EXCEPTION_KINDS.filter((k) => k === kind || kinds.includes(k)),
      { shouldDirty: true },
    );

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 id="exceptions-heading" className="text-base font-bold">
          קרה משהו שהצוות צריך לדעת?
        </h2>
        <YesNo
          labelledBy="exceptions-heading"
          value={hasExceptions}
          onChange={(v) => form.setValue("has_exceptions", v, { shouldDirty: true })}
        />
        {hasExceptions && (
          <>
            <div className="flex flex-wrap gap-2">
              {EXCEPTION_KINDS.map((kind) => (
                <ChipToggle key={kind} pressed={kinds.includes(kind)} onToggle={() => toggleKind(kind)}>
                  {EXCEPTION_LABELS[kind]}
                </ChipToggle>
              ))}
            </div>
            {kinds.map((kind) => (
              <ExceptionBlock key={kind} form={form} kind={kind} pickedIds={pickedIds} names={names} />
            ))}
          </>
        )}
      </section>

      <section className="space-y-2">
        <button
          type="button"
          role="checkbox"
          aria-checked={facilityOk}
          onClick={() => form.setValue("facility_ok", !facilityOk, { shouldDirty: true })}
          className="flex min-h-11 w-full items-start gap-2.5 rounded-xl border bg-card p-3 text-start text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn(
              "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border",
              facilityOk && "border-primary bg-primary text-primary-foreground",
            )}
          >
            {facilityOk && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
          המתקן נשאר נקי ומסודר, וניקיתי בימי ב׳, ד׳ ו־ו׳
        </button>
        {!facilityOk && (
          <>
            <label htmlFor="facility-problem" className="text-sm text-muted-foreground">
              מה הבעיה במתקן?
            </label>
            <Textarea
              id="facility-problem"
              rows={2}
              value={facilityProblem}
              onChange={(e) => form.setValue("facility_problem", e.target.value, { shouldDirty: true })}
            />
          </>
        )}
      </section>

      <section className="space-y-1.5">
        <label htmlFor="trainer-notes" className="text-base font-bold">
          הערות המאמן
        </label>
        <Textarea
          id="trainer-notes"
          rows={3}
          placeholder="לא חובה"
          value={notes}
          onChange={(e) => form.setValue("trainer_notes", e.target.value, { shouldDirty: true })}
        />
      </section>
    </div>
  );
}
