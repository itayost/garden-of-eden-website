/**
 * No "use client": the classes are also read by server components that draw
 * the pills as links. `FilterChips` itself is rendered by client components.
 */
import { cn } from "@/lib/utils";

export interface FilterChip<K extends string = string> {
  key: K;
  label: string;
  /** Left out while the number is not known. */
  count?: number | null;
}

/** A filter pill; what is picked carries the dark outline. Shared by buttons and links. */
export const filterChipClass = (picked: boolean) =>
  cn(
    "inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-card px-3 text-sm outline-none ring-inset transition-colors hover:bg-chip/50 focus-visible:ring-[3px] focus-visible:ring-ring lg:h-9",
    picked ? "font-bold ring-2 ring-forest" : "font-medium ring-1 ring-forest/15",
  );

export function ChipCount({ children }: { children: React.ReactNode }) {
  return <span className="text-[13px] font-medium tabular-nums text-muted-foreground">{children}</span>;
}

/** The row holding the pills: it scrolls sideways on a phone and wraps on a computer. */
export const FILTER_CHIP_ROW_CLASS = "-mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 lg:mx-0 lg:flex-wrap lg:gap-2 lg:px-0";

/** One row of statuses with their counts; exactly one is picked. */
export function FilterChips<K extends string>({
  label,
  chips,
  picked,
  onPick,
}: {
  /** What the row filters by, for a screen reader. */
  label: string;
  chips: readonly FilterChip<K>[];
  picked: K;
  onPick: (key: K) => void;
}) {
  return (
    <div role="group" aria-label={label} className={FILTER_CHIP_ROW_CLASS}>
      {chips.map(({ key, label: text, count }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === picked}
          onClick={() => onPick(key)}
          className={filterChipClass(key === picked)}
        >
          {text}
          {count !== undefined && count !== null && <ChipCount>{count}</ChipCount>}
        </button>
      ))}
    </div>
  );
}
