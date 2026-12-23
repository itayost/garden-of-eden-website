"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { joinDot } from "../../lib/format";
import type { GridRow } from "../../lib/report";
import { branchYearText, displayName, sentAtText } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { AnswerCell } from "./AnswerCell";
import { useLastShown } from "./useLastShown";

interface ResponseSheetProps {
  questions: readonly SurveyQuestion[];
  /** The Response to show, or null while the sheet is closed. */
  row: GridRow | null;
  onClose: () => void;
}

/** One Trainee's Response: every Question with the answer, and the way to their page. */
export function ResponseSheet({ questions, row, onClose }: ResponseSheetProps) {
  const shown = useLastShown(row);

  return (
    <Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {shown !== null && (
          <>
            <SheetHeader className="border-b border-forest/10 pe-12 text-start">
              <SheetTitle className="text-lg font-bold">{displayName(shown.fullName)}</SheetTitle>
              <SheetDescription className="text-[13.5px]">
                {joinDot([branchYearText(shown.branchNames, shown.birthYear), `נשלח ${sentAtText(shown.submittedAt)}`])}
              </SheetDescription>
            </SheetHeader>
            <ol className="divide-y divide-forest/10 px-4">
              {questions.map((question, index) => (
                <li key={question.id} className="py-3.5">
                  <p className="break-words font-semibold leading-snug">
                    {index + 1}. {question.text}
                  </p>
                  <div className="mt-1">
                    <AnswerCell cell={shown.answers[question.id]} />
                  </div>
                </li>
              ))}
            </ol>
            <SheetFooter className="border-t border-forest/10">
              <Button asChild variant="outline" size="tap">
                <Link href={`/admin/users/${shown.profileId}`}>
                  <ExternalLink aria-hidden="true" />
                  לדף החניך
                </Link>
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
