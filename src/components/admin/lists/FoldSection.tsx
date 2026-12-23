"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A part of a long form that folds: its name and, closed, what it holds. */
export function FoldSection({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:px-5"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] font-bold">{title}</span>
            {summary && !open && <span className="block text-[13px] text-muted-foreground">{summary}</span>}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
      </h2>
      {/* Kept in the page while folded, so nothing typed is lost. */}
      <div id={id} hidden={!open} className="border-t border-forest/10 p-4 lg:p-5">
        {children}
      </div>
    </Card>
  );
}
