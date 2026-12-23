"use client";

import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import type { NoteColor } from "@/lib/validations/churned-customers";

interface ChurnedColorPickerProps {
  readonly value: NoteColor;
  readonly onChange: (color: NoteColor) => void;
  readonly disabled?: boolean;
}

const SWATCHES: ReadonlyArray<{ color: NoteColor; label: string; bg: string; ring: string }> = [
  { color: "none", label: "ללא", bg: "bg-card", ring: "ring-1 ring-inset ring-forest/40" },
  { color: "yellow", label: "צהוב", bg: "bg-amber-500", ring: "" },
  { color: "red", label: "אדום", bg: "bg-red-500", ring: "" },
  { color: "green", label: "ירוק", bg: "bg-green-600", ring: "" },
];

export function ChurnedColorPicker({
  value,
  onChange,
  disabled,
}: ChurnedColorPickerProps) {
  const [open, setOpen] = useState(false);
  const current = SWATCHES.find((s) => s.color === value) ?? SWATCHES[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`צבע הערה: ${current.label}`}
          disabled={disabled}
          className="-ms-2 inline-flex size-9 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 xl:-my-1 xl:size-7"
        >
          <span className={`size-3 rounded-full ${current.bg} ${current.ring}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="flex items-center gap-2">
          {SWATCHES.map((s) => (
            <Button
              key={s.color}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={s.label}
              className="size-11 p-0 xl:size-9"
              onClick={() => {
                onChange(s.color);
                setOpen(false);
              }}
            >
              <span className={`h-6 w-6 rounded-full ${s.bg} ${s.ring}`} />
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
