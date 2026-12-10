"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { INTAKE_LIMITS } from "../lib/answers";
import type { AnswerValue, InjuryRow, IntakeOption, IntakeQuestion, RateRow, WeekDay } from "../lib/types";
import { InjuryRows, RankPicker, RateTable, WeekTable } from "./TableFields";

interface QuestionFieldProps {
  question: IntakeQuestion;
  value: AnswerValue | undefined;
  problem: string | undefined;
  onChange: (value: AnswerValue | undefined) => void;
}

const CHIP = "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors";
const chipState = (on: boolean) =>
  on ? "border-forest bg-forest text-gold-light" : "border-input bg-background hover:bg-muted";

/** A tappable option chip; radio for single choices, checkbox for many. */
export function Chip({
  label,
  on,
  role,
  onClick,
}: {
  label: string;
  on: boolean;
  role: "radio" | "checkbox";
  onClick: () => void;
}) {
  return (
    <button type="button" role={role} aria-checked={on} onClick={onClick} className={cn(CHIP, chipState(on))}>
      {role === "checkbox" && on && <Check className="h-4 w-4" aria-hidden="true" />}
      {label}
    </button>
  );
}

function Choices({
  options,
  many,
  labelId,
  chosen,
  onPick,
}: {
  options: readonly IntakeOption[];
  many: boolean;
  labelId: string;
  chosen: readonly string[];
  onPick: (value: string) => void;
}) {
  return (
    <div role={many ? "group" : "radiogroup"} aria-labelledby={labelId} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip key={o.value} label={o.label} on={chosen.includes(o.value)} role={many ? "checkbox" : "radio"} onClick={() => onPick(o.value)} />
      ))}
    </div>
  );
}

const YES_NO: readonly IntakeOption[] = [
  { value: "yes", label: "כן" },
  { value: "no", label: "לא" },
];

/** A number typed as text; an empty box is no answer. */
const toNumber = (text: string): number | undefined => {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : undefined;
};

/**
 * A number typed as text: the box keeps what is typed ("1." on the way to
 * "1.5") and follows the stored number when it changes from outside (a draft
 * restored).
 */
function NumberInput({ labelId, value, onChange }: { labelId: string; value: number | undefined; onChange: (v: number | undefined) => void }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (value !== toNumber(text)) setText(value === undefined ? "" : String(value));
  }
  return (
    <Input
      aria-labelledby={labelId}
      inputMode="decimal"
      dir="ltr"
      className="w-32"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const next = toNumber(e.target.value);
        setShown(next);
        onChange(next);
      }}
    />
  );
}

function Control({ question, value, onChange, labelId }: QuestionFieldProps & { labelId: string }) {
  switch (question.kind) {
    case "text":
      return (
        <Input aria-labelledby={labelId} value={(value as string) ?? ""} maxLength={INTAKE_LIMITS.text} onChange={(e) => onChange(e.target.value)} />
      );
    case "long":
      return (
        <Textarea
          aria-labelledby={labelId}
          value={(value as string) ?? ""}
          maxLength={INTAKE_LIMITS.long}
          rows={3}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "number":
      return (
        <div className="flex items-center gap-2">
          <NumberInput labelId={labelId} value={typeof value === "number" ? value : undefined} onChange={onChange} />
          {question.unit && <span className="text-sm text-muted-foreground">{question.unit}</span>}
        </div>
      );
    case "date":
      return <Input type="date" aria-labelledby={labelId} className="w-48" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} />;
    case "yesno":
    case "single": {
      const options = question.kind === "yesno" ? YES_NO : question.options;
      return (
        <Choices
          options={options}
          many={false}
          labelId={labelId}
          chosen={typeof value === "string" ? [value] : []}
          onPick={(v) => onChange(v === value && question.optional ? undefined : v)}
        />
      );
    }
    case "multi": {
      const chosen = Array.isArray(value) ? (value as string[]) : [];
      return (
        <Choices
          options={question.options}
          many
          labelId={labelId}
          chosen={chosen}
          onPick={(v) => onChange(chosen.includes(v) ? chosen.filter((c) => c !== v) : [...chosen, v])}
        />
      );
    }
    case "scale": {
      const steps = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
      return (
        <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-1.5" dir="ltr">
          {steps.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              onClick={() => onChange(n)}
              className={cn("h-10 w-10 rounded-lg border text-sm font-semibold tabular-nums", chipState(value === n))}
            >
              {n}
            </button>
          ))}
        </div>
      );
    }
    case "rank":
      return <RankPicker question={question} value={(value as string[]) ?? []} onChange={onChange} />;
    case "rate":
      return <RateTable question={question} value={(value as Record<string, RateRow>) ?? {}} onChange={onChange} />;
    case "week":
      return <WeekTable value={value as WeekDay[] | undefined} onChange={onChange} />;
    case "injuries":
      return <InjuryRows value={(value as InjuryRow[]) ?? []} onChange={onChange} />;
  }
}

/** One question: its label, help, control and the problem under it. */
export function QuestionField(props: QuestionFieldProps) {
  const { question, problem } = props;
  const labelId = `q-${question.id}`;
  return (
    <div className="space-y-2" data-question={question.id}>
      <p id={labelId} className="font-medium leading-snug">
        {question.label}
        {question.optional && <span className="ms-1 text-xs font-normal text-muted-foreground">(לא חובה)</span>}
      </p>
      {question.help && <p className="text-sm text-muted-foreground">{question.help}</p>}
      <Control {...props} labelId={labelId} />
      {problem && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
