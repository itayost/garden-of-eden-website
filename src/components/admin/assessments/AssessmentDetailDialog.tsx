"use client";

import Link from "next/link";
import { Check, CircleDashed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isSectionDone } from "@/features/player-assessments/lib/missing-sections";
import { cn } from "@/lib/utils";
import { shortDate } from "@/lib/utils/iso-date";
import type { PlayerAssessment, SectionCompleteness } from "@/types/assessment";

interface AssessmentDetailDialogProps {
  onClose: () => void;
  name: string;
  assessment: PlayerAssessment;
  sections: readonly SectionCompleteness[];
}

/** A partial assessment's sections, what is in and what is left. */
export function AssessmentDetailDialog({ onClose, name, assessment, sections }: AssessmentDetailDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="text-start">
            {name}, {shortDate(assessment.assessment_date)}
          </DialogTitle>
        </DialogHeader>
        <ul className="divide-y divide-forest/10">
          {sections.map((section) => {
            const done = isSectionDone(section);
            return (
              <li key={section.key} className={cn("flex items-center gap-2.5 py-2.5 text-sm", !done && "font-bold")}>
                {done ? (
                  <Check className="size-4 shrink-0 text-done-ink" aria-label="הושלם" />
                ) : (
                  <CircleDashed className="size-4 shrink-0 text-attention-ink" aria-label="חסר" />
                )}
                <span className="flex-1">{section.title}</span>
                <span className="tabular-nums text-muted-foreground">
                  {section.completed}/{section.total}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex gap-2">
          <Button asChild size="tap" className="font-bold">
            <Link href={`/admin/assessments/${assessment.user_id}/${assessment.id}/edit`}>השלמת המבדק</Link>
          </Button>
          <Button type="button" variant="ghost" size="tap" onClick={onClose}>
            סגירה
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
