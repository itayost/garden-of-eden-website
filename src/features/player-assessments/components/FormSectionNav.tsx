"use client";

import { Check, Circle, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";
import { filledCount, FORM_SECTIONS, type FormValues } from "../lib/form-values";

interface FormSectionNavProps {
  values: FormValues;
  /** Position of the open section. */
  open: number;
  disabled: boolean;
  onOpen: (index: number) => void;
}

/** Every section with how much of it is filled; any of them opens at once. */
export function FormSectionNav({ values, open, disabled, onOpen }: FormSectionNavProps) {
  return (
    <ul className="space-y-0.5">
      {FORM_SECTIONS.map((section, index) => {
        const filled = filledCount(values, section);
        const isOpen = index === open;
        const Icon = isOpen ? PenLine : filled === section.fields.length ? Check : Circle;
        return (
          <li key={section.key}>
            <button
              type="button"
              disabled={disabled}
              aria-current={isOpen ? "step" : undefined}
              onClick={() => onOpen(index)}
              className={cn(
                "flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-start text-[14.5px] outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60",
                isOpen ? "bg-forest font-bold text-brand-lime" : "font-medium hover:bg-chip/60",
              )}
            >
              <Icon className={cn("size-4 shrink-0", !isOpen && filled === 0 && "text-muted-foreground")} aria-hidden="true" />
              <span className="flex-1">{section.title}</span>
              <span className={cn("text-[13px] tabular-nums", !isOpen && "text-muted-foreground")}>
                {filled}/{section.fields.length}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
