"use client";

import type { Ref } from "react";
import { cn } from "@/lib/utils";
import { PickButtons } from "@/components/forms/PickButtons";
import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/profile/gender";

interface GenderChoiceProps {
  value: Gender | "" | undefined;
  onChange: (next: Gender) => void;
  disabled?: boolean;
  /** Keeps ids unique when a page holds more than one form. */
  idPrefix: string;
  /** One joined control the height of a text field, for a form of side-by-side fields. */
  compact?: boolean;
  invalid?: boolean;
  firstRef?: Ref<HTMLButtonElement>;
}

const LABEL = "בן או בת";
const OPTIONS = GENDERS.map((value) => ({ value, label: GENDER_LABELS[value] }));

/** The בן / בת choice of /join, the signing page and the staff user form. */
export function GenderChoice({ value, onChange, disabled, idPrefix, compact = false, invalid, firstRef }: GenderChoiceProps) {
  if (!compact) {
    return (
      <PickButtons
        options={OPTIONS}
        value={value}
        onChange={onChange}
        label={LABEL}
        disabled={disabled}
        invalid={invalid}
        idPrefix={idPrefix}
        firstRef={firstRef}
      />
    );
  }
  return (
    <div
      className="grid h-11 grid-cols-2 gap-0.5 rounded-md border border-input p-[3px] lg:h-10"
      role="group"
      aria-label={LABEL}
    >
      {OPTIONS.map((option) => {
        const chosen = value === option.value;
        return (
          <button
            key={option.value}
            id={`${idPrefix}-${option.value}`}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-[5px] text-sm font-medium transition-colors disabled:opacity-60",
              chosen ? "border-primary bg-primary text-primary-foreground" : "border-black/10 hover:bg-muted/60",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
