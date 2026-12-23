"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DiscountDraft } from "@/lib/plans/discount";
import { shekels } from "../../lib/sale-summary";
import { ClosedLine, LineButton } from "./SheetLines";

/**
 * A sale below list price, for Admins and the branch's manager only: one line
 * until it is needed. The receipt and the agreement show the amount paid.
 */
export function DiscountFields({
  idPrefix,
  listPrice,
  value,
  onChange,
  problem,
  disabled,
}: {
  idPrefix: string;
  listPrice: number;
  value: DiscountDraft;
  onChange: (next: DiscountDraft) => void;
  /** Why the draft cannot be sent yet (useDiscount). */
  problem: string | null;
  disabled?: boolean;
}) {
  if (!value.on) {
    return (
      <ClosedLine
        label="הנחה"
        value="אין"
        action="הוספה"
        onOpen={() => onChange({ ...value, on: true })}
        disabled={disabled}
      />
    );
  }
  return (
    <div className="space-y-2 pb-3">
      <div className="flex min-h-13 items-center justify-between gap-3">
        <p className="text-sm font-semibold">הנחה</p>
        <LineButton label="הסרת ההנחה" onClick={() => onChange({ ...value, on: false })} disabled={disabled}>
          הסרה
        </LineButton>
      </div>
      <div className="grid grid-cols-[2fr_3fr] gap-2">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-discount-amount`}>סכום לתשלום (₪)</Label>
          <Input
            id={`${idPrefix}-discount-amount`}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className="h-12 rounded-xl text-base"
            value={value.amount}
            onChange={(e) => onChange({ ...value, amount: e.target.value })}
            disabled={disabled}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-discount-reason`}>סיבת ההנחה</Label>
          <Input
            id={`${idPrefix}-discount-reason`}
            placeholder="למשל: אח שני, מלגה"
            className="h-12 rounded-xl text-base"
            value={value.reason}
            onChange={(e) => onChange({ ...value, reason: e.target.value })}
            maxLength={300}
            disabled={disabled}
          />
        </div>
      </div>
      {/* Nothing to correct until an amount is typed. */}
      {problem && value.amount !== "" && <p className="text-xs text-destructive">{problem}</p>}
      <p className="text-[13px] text-muted-foreground">
        מחיר מחירון {shekels(listPrice)}. הקבלה וההסכם יציגו את הסכום ששולם.
      </p>
    </div>
  );
}
