"use client";

import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { Card } from "@/components/ui/card";
import {
  PARAMETER_SECTIONS,
  sectionCount,
  sectionGap,
  type ParameterSection,
  type ParameterValues,
} from "@/features/development-book/lib/parameter-form";
import { cn } from "@/lib/utils";

interface ParameterSectionNavProps {
  values: ParameterValues;
  open: ParameterSection;
  onOpen: (section: ParameterSection) => void;
}

/** The parameter's five parts, each naming what it still lacks. */
export function ParameterSectionNav({ values, open, onOpen }: ParameterSectionNavProps) {
  const sections = PARAMETER_SECTIONS.map((section) => ({
    ...section,
    gap: sectionGap(values, section.key),
    count: sectionCount(values, section.key),
  }));
  return (
    <>
      <Card className="hidden p-3 lg:block">
        <nav aria-label="חלקי הפרמטר">
          <ul className="space-y-1">
            {sections.map(({ key, title, gap, count }) => (
              <li key={key}>
                <button
                  type="button"
                  aria-current={key === open ? "step" : undefined}
                  onClick={() => onOpen(key)}
                  className={cn(
                    "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-1.5 text-start leading-snug outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
                    key === open ? "bg-chip font-bold ring-2 ring-forest" : "font-medium hover:bg-chip/50",
                  )}
                >
                  <span>
                    {title}
                    {gap && <span className="block text-[13px] font-semibold text-attention-ink">{gap}</span>}
                  </span>
                  {count ? <ChipCount>{count}</ChipCount> : null}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </Card>
      <nav aria-label="חלקי הפרמטר" className={cn(FILTER_CHIP_ROW_CLASS, "lg:hidden")}>
        {sections.map(({ key, title, gap, count }) => (
          <button
            key={key}
            type="button"
            aria-current={key === open ? "step" : undefined}
            onClick={() => onOpen(key)}
            className={filterChipClass(key === open)}
          >
            {title}
            {count ? <ChipCount>{count}</ChipCount> : null}
            {gap && (
              <>
                <span className="size-2 rounded-full bg-attention-ink" aria-hidden="true" />
                <span className="sr-only">{gap}</span>
              </>
            )}
          </button>
        ))}
      </nav>
    </>
  );
}
