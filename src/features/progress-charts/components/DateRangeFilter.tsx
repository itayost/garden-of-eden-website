"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DateRangePreset } from "../types";
import { DATE_RANGE_PRESETS } from "../lib/config/metric-definitions";

interface DateRangeFilterProps {
  selected: DateRangePreset;
  onChange: (preset: DateRangePreset) => void;
}

export function DateRangeFilter({ selected, onChange }: DateRangeFilterProps) {
  return (
    <Tabs
      value={selected}
      onValueChange={(v) => onChange(v as DateRangePreset)}
      dir="rtl"
    >
      <TabsList className="h-8 in-[.trainee-area]:h-9 in-[.trainee-area]:rounded-xl in-[.trainee-area]:border in-[.trainee-area]:border-forest/10 in-[.trainee-area]:bg-card">
        {DATE_RANGE_PRESETS.map((preset) => (
          <TabsTrigger
            key={preset.value}
            value={preset.value}
            className="text-xs px-3 in-[.trainee-area]:rounded-lg in-[.trainee-area]:font-bold in-[.trainee-area]:text-muted-foreground in-[.trainee-area]:data-[state=active]:bg-forest in-[.trainee-area]:data-[state=active]:text-brand-lime in-[.trainee-area]:data-[state=active]:shadow-none"
          >
            {preset.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
