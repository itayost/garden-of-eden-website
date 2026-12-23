"use client";

import { useRef, type KeyboardEvent } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EXCEPTION_KINDS,
  EXCEPTION_LABELS,
  type ExceptionEntry,
  type ExceptionKind,
  type ShiftReportFormData,
} from "@/lib/validations/shift-report";
import type { ReportField, ReportProblem } from "@/lib/shift-report/steps";
import { facilityStatement } from "@/lib/shift-report/report-date";
import { ChipToggle } from "./ChipToggle";
import { FieldError, LimitedTextarea, errorId, fieldId, problemFor } from "./ReportFields";

interface StepWrapUpProps {
  form: UseFormReturn<ShiftReportFormData>;
  names: ReadonlyMap<string, string>;
  problems: readonly ReportProblem[];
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
  invalid,
  describedBy,
}: {
  value: boolean | null;
  onChange: (v: boolean) => void;
  labelledBy: string;
  invalid: boolean;
  describedBy?: string;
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
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-required="true"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={cn("grid grid-cols-2 overflow-hidden rounded-lg border", invalid && "border-destructive ring-2 ring-destructive/20")}
    >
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
            value === option ? "bg-forest font-bold text-brand-lime" : "bg-card hover:bg-muted",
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
  problems,
}: {
  form: UseFormReturn<ShiftReportFormData>;
  kind: ExceptionKind;
  pickedIds: string[];
  names: ReadonlyMap<string, string>;
  problems: readonly ReportProblem[];
}) {
  const entry = useWatch({ control: form.control, name: `exceptions.${kind}` }) as ExceptionEntry;
    const traineesField = kind === "parents" ? null : (`${kind}_trainees` as ReportField);
  const textField = `${kind}_text` as ReportField;
  const traineesError = traineesField ? problemFor(problems, traineesField) : null;
  const textError = problemFor(problems, textField);
  const toggle = (id: string) =>
    form.setValue(
      `exceptions.${kind}.traineeIds`,
      entry.traineeIds.includes(id) ? entry.traineeIds.filter((t) => t !== id) : [...entry.traineeIds, id],
      { shouldDirty: true },
    );

  return (
    <div className="space-y-2 rounded-2xl border border-forest/10 bg-card p-3">
      <p id={`exception-${kind}-label`} className="text-sm font-semibold">
        {EXCEPTION_LABELS[kind]}
      </p>
      {traineesField && (
        <div className="space-y-1.5">
          <div
            id={fieldId(traineesField)}
            role="group"
            aria-labelledby={`exception-${kind}-label`}
            aria-describedby={traineesError ? errorId(traineesField) : undefined}
            tabIndex={-1}
            className="flex flex-wrap gap-1.5 rounded-lg outline-none"
          >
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
          <FieldError field={traineesField} message={traineesError} />
        </div>
      )}
      <label htmlFor={fieldId(textField)} className="sr-only">
        מה קרה: {EXCEPTION_LABELS[kind]}
      </label>
      <LimitedTextarea
        id={fieldId(textField)}
        field={textField}
        error={textError}
        value={entry.text}
        placeholder={TEXT_PLACEHOLDER[kind]}
        onChange={(v) => form.setValue(`exceptions.${kind}.text`, v, { shouldDirty: true })}
      />
    </div>
  );
}

/** Step 2: one question for anything the staff must know, the facility, and the coach's notes. */
export function StepWrapUp({ form, names, problems }: StepWrapUpProps) {
  const pickedIds = (useWatch({ control: form.control, name: "trainee_ids" }) as string[]) ?? [];
  const hasExceptions = useWatch({ control: form.control, name: "has_exceptions" }) as boolean | null;
  const kinds = (useWatch({ control: form.control, name: "exception_kinds" }) as ExceptionKind[]) ?? [];
  const facilityOk = useWatch({ control: form.control, name: "facility_ok" }) as boolean;
  const reportDate = useWatch({ control: form.control, name: "report_date" }) as string;
  const facilityProblem = (useWatch({ control: form.control, name: "facility_problem" }) as string) ?? "";
  const notes = (useWatch({ control: form.control, name: "trainer_notes" }) as string) ?? "";

  const answerError = problemFor(problems, "has_exceptions");
  const kindsError = problemFor(problems, "exception_kinds");
  const facilityError = problemFor(problems, "facility_problem");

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
        <div id={fieldId("has_exceptions")} className="space-y-1.5">
          <YesNo
            labelledBy="exceptions-heading"
            value={hasExceptions}
            invalid={answerError !== null}
            describedBy={answerError ? errorId("has_exceptions") : undefined}
            onChange={(v) => form.setValue("has_exceptions", v, { shouldDirty: true })}
          />
          <FieldError field="has_exceptions" message={answerError} />
        </div>
        {hasExceptions && (
          <>
            <div className="space-y-1.5">
              <div
                id={fieldId("exception_kinds")}
                role="group"
                aria-label="מה קרה"
                aria-describedby={kindsError ? errorId("exception_kinds") : undefined}
                tabIndex={-1}
                className="flex flex-wrap gap-2 rounded-lg outline-none"
              >
                {EXCEPTION_KINDS.map((kind) => (
                  <ChipToggle key={kind} pressed={kinds.includes(kind)} onToggle={() => toggleKind(kind)}>
                    {EXCEPTION_LABELS[kind]}
                  </ChipToggle>
                ))}
              </div>
              <FieldError field="exception_kinds" message={kindsError} />
            </div>
            {kinds.map((kind) => (
              <ExceptionBlock key={kind} form={form} kind={kind} pickedIds={pickedIds} names={names} problems={problems} />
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
          className="flex min-h-11 w-full items-start gap-2.5 rounded-2xl border border-forest/10 bg-card p-3 text-start text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn(
              "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border",
              facilityOk && "border-forest bg-forest text-brand-lime",
            )}
          >
            {facilityOk && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
          {facilityStatement(reportDate)}
        </button>
        {!facilityOk && (
          <>
            <label htmlFor={fieldId("facility_problem")} className="text-sm text-muted-foreground">
              לא נשאר נקי? מה הבעיה במתקן?
            </label>
            <LimitedTextarea
              id={fieldId("facility_problem")}
              field="facility_problem"
              error={facilityError}
              value={facilityProblem}
              onChange={(v) => form.setValue("facility_problem", v, { shouldDirty: true })}
            />
          </>
        )}
      </section>

      <section className="space-y-1.5">
        <label htmlFor="trainer-notes" className="text-base font-bold">
          הערות המאמן
        </label>
        <LimitedTextarea
          id="trainer-notes"
          rows={3}
          placeholder="לא חובה"
          value={notes}
          onChange={(v) => form.setValue("trainer_notes", v, { shouldDirty: true })}
        />
      </section>
    </div>
  );
}
