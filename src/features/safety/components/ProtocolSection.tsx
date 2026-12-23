"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SafetySection } from "../../../../content/safety-protocol";
import { ProtocolSteps } from "./ProtocolSteps";

/** One part of the protocol: open on a computer and in print, one line that opens with a tap on a phone. */
export function ProtocolSection({ section }: { section: SafetySection }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className="scroll-mt-20 break-inside-avoid bg-card lg:rounded-2xl lg:border lg:border-forest/10 lg:p-5"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-start font-bold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:hidden print:hidden"
      >
        {section.title}
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      <div id={bodyId} className={cn("px-4 pb-4 lg:block lg:p-0 print:block print:pt-4", !open && "max-lg:hidden")}>
        <h2 id={`${section.id}-title`} className="text-[17px] font-bold leading-snug max-lg:hidden print:block">
          {section.title}
        </h2>
        <p className="text-sm text-muted-foreground">{section.subtitle}</p>
        <ProtocolSteps items={section.items} />
      </div>
    </section>
  );
}
