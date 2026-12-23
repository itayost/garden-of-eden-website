"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { isValidDateString } from "@/lib/validations/common";
import { rangeLabel } from "../lib/format";
import type { RangePreset, ReportRange } from "../lib/range";

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: "day", label: "היום" },
  { value: "week", label: "שבוע" },
  { value: "month", label: "חודש" },
  { value: "custom", label: "טווח" },
];

/**
 * A date input reports every keystroke: typing a year passes through 0002-,
 * 0020- and 0202-. Only a full date from this century moves the report, so
 * the page does not clip the half-typed range and reset the field.
 */
const isSettledDate = (value: string) => isValidDateString(value) && value >= "2000-01-01";

/** Both ends settled and in order: a reversed range mid-edit would fall back to "day". */
const isSettledRange = (from: string, to: string) => isSettledDate(from) && isSettledDate(to) && from <= to;

/** Day, week, month or a typed range, kept in the URL so the server page reads it. */
export function RangeControl({ range }: { range: ReportRange }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);

  const go = (next: Record<string, string | null>) => {
    const entries = [...search.entries()].filter(([key]) => !(key in next));
    const added = Object.entries(next).filter((entry): entry is [string, string] => entry[1] !== null);
    router.push(`${pathname}?${new URLSearchParams([...entries, ...added]).toString()}`);
  };

  const choose = (preset: RangePreset) => {
    if (preset === "day") go({ range: null, from: null, to: null });
    else if (preset === "custom") go({ range: "custom", from, to });
    else go({ range: preset, from: null, to: null });
  };

  const changeFrom = (value: string) => {
    setFrom(value);
    if (isSettledRange(value, to)) go({ range: "custom", from: value, to });
  };
  const changeTo = (value: string) => {
    setTo(value);
    if (isSettledRange(from, value)) go({ range: "custom", from, to: value });
  };

  return (
    <>
      <div
        role="radiogroup"
        aria-label="טווח הדוח"
        className="flex w-full gap-1 rounded-xl border border-forest/10 bg-card p-1 lg:w-auto"
      >
        {PRESETS.map((p) => (
          <button
            key={p.value}
            type="button"
            role="radio"
            aria-checked={range.preset === p.value}
            onClick={() => choose(p.value)}
            className={cn(
              "h-11 flex-1 rounded-lg px-4 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring lg:h-10",
              range.preset === p.value ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      {range.preset === "custom" ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground max-lg:w-full">
          <RangeDate label="מתאריך" value={from} onChange={changeFrom} />
          <span aria-hidden="true">עד</span>
          <RangeDate label="עד תאריך" value={to} onChange={changeTo} />
        </div>
      ) : (
        <p className="text-[15px] font-medium">{rangeLabel(range)}</p>
      )}
    </>
  );
}

function RangeDate({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="max-lg:flex-1">
      <Input
        type="date"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-xl border-forest/15 bg-card text-foreground lg:h-10 lg:w-[8.75rem]"
      />
    </div>
  );
}
