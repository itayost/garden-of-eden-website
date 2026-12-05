"use client";

import { AlertCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MAX_TEXT } from "@/lib/validations/shift-report";
import type { ReportField, ReportProblem } from "@/lib/shift-report/steps";

/** The element a problem points at, so the form can scroll to it. */
export function fieldId(field: ReportField): string {
  return `report-field-${field}`;
}

export function errorId(field: ReportField): string {
  return `report-field-${field}-error`;
}

export function problemFor(problems: readonly ReportProblem[], field: ReportField): string | null {
  return problems.find((p) => p.field === field)?.message ?? null;
}

/** A field's problem, right under it. Read out when it appears. */
export function FieldError({ field, message }: { field: ReportField; message: string | null }) {
  if (!message) return null;
  return (
    <p id={errorId(field)} role="alert" className="flex items-center gap-1.5 text-sm font-medium text-destructive">
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

/** Shown once a text is near its limit, so a long note is never cut off unseen. */
const COUNTER_FROM = MAX_TEXT - 200;

interface LimitedTextareaProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  /** The field this text answers, when the form can flag it. */
  field?: ReportField;
  error?: string | null;
  className?: string;
}

/** A report text box: capped at the report's limit, with a counter near it and the field's error below. */
export function LimitedTextarea({ id, value, onChange, rows = 2, placeholder, field, error = null, className }: LimitedTextareaProps) {
  const counterId = `${id}-counter`;
  const near = value.length >= COUNTER_FROM;
  const describedBy = [error && field ? errorId(field) : null, near ? counterId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1">
      <Textarea
        id={id}
        rows={rows}
        value={value}
        maxLength={MAX_TEXT}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={className}
      />
      {near && (
        <p
          id={counterId}
          className={cn("text-end text-xs tabular-nums", value.length >= MAX_TEXT ? "text-destructive" : "text-muted-foreground")}
        >
          {value.length.toLocaleString("he-IL")} מתוך {MAX_TEXT.toLocaleString("he-IL")} תווים
        </p>
      )}
      {field && <FieldError field={field} message={error} />}
    </div>
  );
}
