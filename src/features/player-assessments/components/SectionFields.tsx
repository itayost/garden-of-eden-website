"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ASSESSMENT_LABELS_HE, ASSESSMENT_UNITS } from "@/types/assessment";
import { cn } from "@/lib/utils";
import {
  JUDGED_OPTIONS,
  typedNumber,
  type AssessmentField,
  type FormSection,
  type FormValues,
} from "../lib/form-values";
import { ChangeText } from "./ChangeText";

interface SectionFieldsProps {
  section: FormSection;
  values: FormValues;
  problems: Partial<Record<AssessmentField, string>>;
  /** The last value of each field before this assessment, for "קודם" and the change. */
  before: FormValues;
  onChange: (field: AssessmentField, value: string) => void;
}

/** The fields of the open section, each with the last value and how the new one compares. */
export function SectionFields({ section, values, problems, before, onChange }: SectionFieldsProps) {
  return (
    <div className="grid gap-x-6 gap-y-5 lg:grid-cols-2">
      {section.fields.map((field) => (
        <Field
          key={field}
          field={field}
          type={section.type}
          value={values[field]}
          before={before[field]}
          problem={problems[field]}
          onChange={(value) => onChange(field, value)}
        />
      ))}
    </div>
  );
}

interface FieldProps {
  field: AssessmentField;
  type: FormSection["type"];
  value: string;
  before: string;
  problem: string | undefined;
  onChange: (value: string) => void;
}

const BOX_CLASS = "rounded-xl border-forest/50 bg-card shadow-none";

function Field({ field, type, value, before, problem, onChange }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const shared = { id, "aria-invalid": problem !== undefined, "aria-describedby": noteId };
  const options = JUDGED_OPTIONS[field] ?? [];
  const beforeText = options.find((option) => option.value === before)?.label ?? before;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[14.5px] font-semibold">
        {ASSESSMENT_LABELS_HE[field]}
      </Label>
      {type === "number" && (
        <div className="relative">
          <Input
            {...shared}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn(BOX_CLASS, "h-[52px] pe-20 text-lg font-bold tabular-nums md:text-lg lg:h-11")}
          />
          <span className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-sm text-muted-foreground">
            {ASSESSMENT_UNITS[field]}
          </span>
        </div>
      )}
      {type === "select" && (
        <Select dir="rtl" value={value} onValueChange={onChange}>
          <SelectTrigger {...shared} className={cn(BOX_CLASS, "w-full data-[size=default]:h-[52px] lg:data-[size=default]:h-11")}>
            <SelectValue placeholder="בחירה" />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {type === "textarea" && (
        <Textarea {...shared} value={value} onChange={(e) => onChange(e.target.value)} className={cn(BOX_CLASS, "min-h-24")} />
      )}
      <div id={noteId} className="space-y-0.5 text-[13.5px]">
        {problem && <p className="font-semibold text-destructive">{problem}</p>}
        {before !== "" && (
          <p className="text-muted-foreground">
            <span className={cn(type === "textarea" && "line-clamp-2")}>קודם: {beforeText}</span>
            {type === "number" && (
              <span className="ms-2.5">
                <ChangeText field={field} before={Number(before)} now={typedNumber(field, value)} />
              </span>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
