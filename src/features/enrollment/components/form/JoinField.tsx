"use client";

import type { ComponentProps } from "react";
import type { Control, FieldValues, Path } from "react-hook-form";
import { Lock } from "lucide-react";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GenderChoice } from "@/components/forms/GenderChoice";
import { cn } from "@/lib/utils";

const LABEL_CLASS = "text-[13.5px] font-semibold leading-snug";
const MESSAGE_CLASS = "text-[13.5px] font-semibold";
/** 16px on every screen, so iOS does not zoom in; the margin clears the sticky header and bar. */
const BOX_CLASS = "scroll-my-24 rounded-xl px-3.5 text-base shadow-none md:text-base";
/** A field taken from the child's account: shown, not editable. */
const LOCKED_CLASS =
  "read-only:border-forest/12 read-only:bg-chip has-[input:read-only]:border-forest/12 has-[input:read-only]:bg-chip has-[input:read-only]:[&>svg]:hidden";

interface FieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

interface JoinFieldProps<T extends FieldValues>
  extends FieldProps<T>,
    Pick<ComponentProps<"input">, "type" | "inputMode" | "autoComplete" | "placeholder" | "max"> {
  /** A line under the field. */
  note?: string;
  /** Digits and addresses are typed left to right, and sit at the right edge like the rest. */
  ltr?: boolean;
  locked?: boolean;
}

/** One text or date field of the sign-up forms: label, box, error, note. */
export function JoinField<T extends FieldValues>({
  control,
  name,
  label,
  required,
  disabled,
  className,
  note,
  ltr,
  locked,
  ...input
}: JoinFieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start gap-1.5", className)}>
          <FormLabel required={required} className={LABEL_CLASS}>{label}</FormLabel>
          <div className="relative">
            <FormControl>
              <Input
                {...field}
                {...input}
                value={field.value ?? ""}
                dir={ltr ? "ltr" : undefined}
                readOnly={locked}
                disabled={disabled}
                className={cn("h-12", BOX_CLASS, ltr && "text-right", locked && LOCKED_CLASS)}
              />
            </FormControl>
            {locked && (
              <Lock className="pointer-events-none absolute end-3.5 top-[15px] size-[18px] text-muted-foreground" aria-hidden />
            )}
          </div>
          <FormMessage className={MESSAGE_CLASS} />
          {note && <FormDescription className="text-[13px] leading-snug">{note}</FormDescription>}
        </FormItem>
      )}
    />
  );
}

export function JoinTextArea<T extends FieldValues>({ control, name, label, disabled, className }: FieldProps<T>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn("content-start gap-1.5", className)}>
          <FormLabel className={LABEL_CLASS}>{label}</FormLabel>
          <FormControl>
            <Textarea {...field} value={field.value ?? ""} rows={2} disabled={disabled} className={cn("py-2.5", BOX_CLASS)} />
          </FormControl>
          <FormMessage className={MESSAGE_CLASS} />
        </FormItem>
      )}
    />
  );
}

export function JoinGender<T extends FieldValues>({ control, name, label, disabled, idPrefix }: FieldProps<T> & { idPrefix: string }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className="content-start gap-1.5">
          <FormLabel required className={LABEL_CLASS}>{label}</FormLabel>
          <GenderChoice
            value={field.value}
            onChange={field.onChange}
            disabled={disabled}
            idPrefix={idPrefix}
            invalid={fieldState.invalid}
            firstRef={field.ref}
          />
          <FormMessage className={MESSAGE_CLASS} />
        </FormItem>
      )}
    />
  );
}

/** Two fields in a row from a tablet up. */
export function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
