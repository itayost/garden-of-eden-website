"use client";

import { cn } from "@/lib/utils";

/** Two or three choices in one box; the picked one carries the dark outline. */
export function SegmentChoice<V extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  /** What is chosen, for a screen reader. */
  label: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-1 rounded-xl border border-forest/15 p-1" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const picked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={picked}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-11 min-w-0 flex-1 rounded-lg px-2 text-sm font-medium outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
              picked ? "bg-chip font-bold ring-2 ring-forest" : "hover:bg-chip/50",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
