"use client";

import { useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { shortDateIn } from "@/lib/utils/iso-date";

/** The optional parts of a payment sheet: a line each, opened only by whoever needs them. */
export function SheetLines({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-forest/10 border-y border-forest/10">{children}</div>;
}

/** "הנחה אין ... הוספה". */
export function ClosedLine({
  label,
  value,
  action,
  onOpen,
  disabled,
}: {
  label: string;
  value: string;
  action: string;
  onOpen: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-h-13 items-center justify-between gap-3">
      <p className="text-sm">
        <span className="font-semibold">{label}</span> <span className="text-muted-foreground">{value}</span>
      </p>
      <LineButton label={`${label}: ${action}`} onClick={onOpen} disabled={disabled}>
        {action}
      </LineButton>
    </div>
  );
}

export function LineButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-11 items-center rounded px-1 text-sm font-semibold underline decoration-forest/40 underline-offset-4 outline-none hover:decoration-forest focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      {children}
    </button>
  );
}

interface StartDateLineProps {
  id: string;
  value: string;
  min: string;
  max: string;
  hint: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function StartDateLine({ id, value, min, max, hint, onChange, disabled }: StartDateLineProps) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <ClosedLine
        label="תאריך תחילה"
        value={value === min || value === "" ? "היום" : shortDateIn(value, min)}
        action="שינוי"
        onOpen={() => setOpen(true)}
        disabled={disabled}
      />
    );
  }
  return (
    <div className="space-y-1 py-3">
      <Label htmlFor={id}>תאריך תחילה</Label>
      <Input
        id={id}
        type="date"
        className="h-12 rounded-xl text-base"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function WhatsAppLine({
  id,
  label,
  phone,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  /** The number it goes to, as shown. */
  phone?: string | null;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-h-13 items-center justify-between gap-3 py-2">
      <Label htmlFor={id} className="block leading-snug">
        {label}
        {phone && (
          <span className="block text-end text-[13px] font-normal text-muted-foreground" dir="ltr">
            {phone}
          </span>
        )}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}
