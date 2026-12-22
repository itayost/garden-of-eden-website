"use client";

import { cn } from "@/lib/utils";
import { GENDERS, GENDER_LABELS, type Gender } from "@/lib/profile/gender";

interface GenderChoiceProps {
  value: Gender | "" | undefined;
  onChange: (next: Gender) => void;
  disabled?: boolean;
  /** Keeps ids unique when a page holds more than one form. */
  idPrefix: string;
  /** One joined control the height of a text field, for a form of side-by-side fields. */
  compact?: boolean;
}

/** The בן / בת choice of /join, the signing page and the staff user form. */
export function GenderChoice({ value, onChange, disabled, idPrefix, compact = false }: GenderChoiceProps) {
  return (
    <div className={cn("grid grid-cols-2", compact ? "h-11 gap-0.5 rounded-md border border-input p-[3px] lg:h-10" : "gap-3")}
      role="group"
      aria-label="בן או בת"
    >
      {GENDERS.map((option) => {
        const chosen = value === option;
        return (
          <button
            key={option}
            id={`${idPrefix}-${option}`}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={cn(
              "font-medium transition-colors disabled:opacity-60",
              compact ? "rounded-[5px] text-sm" : "min-h-12 rounded-xl border p-3 text-base",
              chosen
                ? "border-primary bg-primary text-primary-foreground"
                : "border-black/10 hover:bg-muted/60",
            )}
          >
            {GENDER_LABELS[option]}
          </button>
        );
      })}
    </div>
  );
}
