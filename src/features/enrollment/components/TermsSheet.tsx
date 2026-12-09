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
    <div className="space-y-6 text-sm leading-6">
      {sections.map((section) => (
        <section key={section.title}>
          <h3 className="mb-2 font-bold">{section.title}</h3>
          <ul className="list-disc space-y-1 ps-5">
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="text-xs text-muted-foreground">גרסה {version}</p>
    </div>
  );
}

/** The branch's תקנון, opened from the declaration checkbox without leaving the form. */
export function TermsSheet({ terms }: { terms: BranchTerms }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button type="button" className="underline underline-offset-2">
          תקנון גארדן אוף עדן
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto" dir="rtl" aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>{terms.title}</SheetTitle>
        </SheetHeader>
        <div className="py-4">
          <TermsBody terms={terms} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
