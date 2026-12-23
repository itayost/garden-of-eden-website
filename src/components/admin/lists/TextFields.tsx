"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** For English text and addresses. */
  ltr?: boolean;
  type?: "text" | "number" | "url" | "tel";
  /** For a number: "any" lets a fraction through the browser's own check. */
  step?: string;
  className?: string;
}

/** A labelled one-line field in the staff forms' shape. */
export function TextField({ id, label, value, onChange, placeholder, disabled, ltr, type = "text", step, className }: TextFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        dir={ltr ? "ltr" : undefined}
        className="h-11 rounded-xl"
      />
    </div>
  );
}

/** A labelled text that grows with what is written. */
export function AreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  rows = 2,
  className,
}: Omit<TextFieldProps, "ltr" | "type" | "step"> & { rows?: number }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className="rounded-xl"
      />
    </div>
  );
}
