"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  VALIDITY_UNIT_LABELS,
  validityDays,
  validityLabel,
  validityParts,
  validityProblem,
  type ValidityUnit,
} from "@/lib/plans/validity";

const UNITS = Object.keys(VALIDITY_UNIT_LABELS) as ValidityUnit[];

/**
 * A product's validity, chosen in months, weeks or days and stored as days.
 * Reports the days, or null while what is typed cannot be saved.
 */
export function ValidityField({
  initialDays,
  disabled,
  onChange,
}: {
  initialDays: number;
  disabled?: boolean;
  onChange: (days: number | null) => void;
}) {
  const initial = validityParts(initialDays);
  const [amount, setAmount] = useState(String(initial.amount));
  const [unit, setUnit] = useState<ValidityUnit>(initial.unit);

  const validity = { amount: amount.trim() === "" ? Number.NaN : Number(amount), unit };
  const problem = validityProblem(validity);
  const days = problem ? null : validityDays(validity);

  const update = (nextAmount: string, nextUnit: ValidityUnit) => {
    setAmount(nextAmount);
    setUnit(nextUnit);
    const next = { amount: nextAmount.trim() === "" ? Number.NaN : Number(nextAmount), unit: nextUnit };
    onChange(validityProblem(next) ? null : validityDays(next));
  };

  return (
    <div className="space-y-1 sm:col-span-2">
      <Label htmlFor="p-validity">תוקף</Label>
      <div className="flex gap-2">
        <Input
          id="p-validity"
          type="number"
          inputMode="numeric"
          min={1}
          className="w-24"
          value={amount}
          onChange={(e) => update(e.target.value, unit)}
          disabled={disabled}
          aria-invalid={problem !== null}
        />
        <Select value={unit} onValueChange={(v) => update(amount, v as ValidityUnit)} disabled={disabled}>
          <SelectTrigger className="w-32" aria-label="יחידת התוקף">
            <SelectValue />
          </SelectTrigger>
          <SelectContent dir="rtl">
            {UNITS.map((u) => (
              <SelectItem key={u} value={u}>
                {VALIDITY_UNIT_LABELS[u]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {days === null ? (
        <p className="text-xs text-destructive">{problem}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          ההורים יראו &quot;בתוקף {validityLabel(days)}&quot;
          {validityParts(days).unit === "days" ? "" : ` (${days} ימים)`} באתר, בהרשמה ובתקנון.
        </p>
      )}
      {days !== null && days !== initialDays && (
        <p className="text-xs text-muted-foreground">
          חל על כל מה שישולם מעכשיו, גם על קישורי תשלום שנשלחו ועוד לא שולמו. מסלולים שכבר נמכרו שומרים את
          התוקף שנמכרו בו.
        </p>
      )}
    </div>
  );
}
