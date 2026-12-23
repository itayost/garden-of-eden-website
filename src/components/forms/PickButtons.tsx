"use client";

import type { Ref } from "react";
import { cn } from "@/lib/utils";

interface PickButtonsProps<V extends string> {
  options: readonly { value: V; label: string }[];
  value: V | "" | undefined;
  onChange: (next: V) => void;
  /** Names the group for a screen reader. */
  label: string;
  disabled?: boolean;
  invalid?: boolean;
  idPrefix?: string;
  /** The first button, so a form can move the focus here on an error. */
  firstRef?: Ref<HTMLButtonElement>;
}

/** A short choice as buttons side by side; the picked one has the dark outline. */
export function PickButtons<V extends string>({
  options,
  value,
  onChange,
  label,
  disabled,
  invalid,
  idPrefix,
  firstRef,
}: PickButtonsProps<V>) {
  return (
    <div className="flex gap-2.5" role="group" aria-label={label}>
      {options.map((option, index) => {
        const chosen = value === option.value;
        return (
          <button
            key={option.value}
            ref={index === 0 ? firstRef : undefined}
            id={idPrefix ? `${idPrefix}-${option.value}` : undefined}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-12 flex-1 scroll-my-24 rounded-xl px-2.5 py-1.5 text-[15.5px] text-forest transition-colors disabled:opacity-60",
              chosen
                ? "bg-chip font-bold ring-2 ring-inset ring-forest"
                : invalid
                  ? "bg-white font-medium ring-2 ring-inset ring-destructive"
                  : "bg-white font-medium ring-1 ring-inset ring-input hover:bg-forest/5",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
