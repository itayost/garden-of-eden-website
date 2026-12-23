"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { BranchTerms } from "../../../../content/terms";

/**
 * A branch's תקנון, as branchTermsWithCatalog() builds it: the branch's own
 * text with each plan's validity from its catalog.
 */
export function TermsBody({ terms }: { terms: BranchTerms }) {
  const { sections, version } = terms;
  return (
    <div className="space-y-5 text-[14.5px] leading-relaxed">
      {sections.map((section) => (
        <section key={section.title}>
          <h3 className="mb-2 text-base font-bold">{section.title}</h3>
          <ul className="list-disc space-y-1.5 ps-5">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-[13px] text-muted-foreground">
        גרסה <bdi dir="ltr">{version}</bdi>
      </p>
    </div>
  );
}

/** The branch's תקנון, opened from the declaration checkbox without leaving the form. */
export function TermsSheet({ terms, label }: { terms: BranchTerms; label: string }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" className="inline font-semibold underline underline-offset-[3px]">
          {label}
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[85dvh] max-w-3xl gap-0 rounded-t-[20px] bg-white text-forest"
        dir="rtl"
        aria-describedby={undefined}
      >
        <SheetHeader className="border-b border-forest/12 pe-14">
          <SheetTitle className="text-[19px] font-bold">{terms.title}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 overflow-y-auto p-[18px]">
          <TermsBody terms={terms} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
