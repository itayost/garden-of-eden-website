"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SummarySectionProps {
  title: string;
  /** What the amounts are, beside the title on a computer. */
  meta: string;
  /** What waits inside, beside the title on a phone. */
  phoneMeta: string;
  /** The card's place in the computer's side column. */
  className?: string;
  children: ReactNode;
}

/**
 * One breakdown of the income: a card of its own, always open, on a computer;
 * a closed row of the shared card on a phone. CSS picks between them, so the
 * server render has no flash.
 */
export function SummarySection({ title, meta, phoneMeta, className, children }: SummarySectionProps) {
  const [open, setOpen] = useState(false);

  return (
    <section
      className={cn(
        "max-lg:border-t max-lg:border-forest/10 max-lg:first:border-t-0 lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card lg:p-5",
        className,
      )}
    >
      <div className="hidden items-baseline justify-between gap-3 lg:flex">
        <h2 className="text-[17px] font-bold">{title}</h2>
        <span className="text-[13px] text-muted-foreground">{meta}</span>
      </div>
      {/* The heading holds the button: a heading inside a button loses its role. */}
      <h2 className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-h-12 w-full items-center justify-between gap-3 text-start text-[15px] font-bold"
        >
          {title}
          <span className="flex items-center gap-2 text-[13px] font-normal text-muted-foreground">
            {phoneMeta}
            <ChevronDown
              className={cn("size-4 text-foreground transition-transform", open && "rotate-180")}
              aria-hidden="true"
            />
          </span>
        </button>
      </h2>
      <div className={cn("max-lg:pb-4 lg:mt-3", !open && "max-lg:hidden")}>{children}</div>
    </section>
  );
}
