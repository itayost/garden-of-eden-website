"use client";

import Link from "next/link";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { joinDot } from "../../lib/format";
import type { GridRow, QuestionSummary, TextAnswer } from "../../lib/report";
import { answerGroups, answeredLine, branchYearText, displayName, israelDayMonth } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { Distribution } from "./Distribution";
import { KIND_META } from "./kind-meta";
import { useLastShown } from "./useLastShown";

interface QuestionResultsSheetProps {
  questions: readonly SurveyQuestion[];
  summaries: readonly QuestionSummary[];
  /** Every Response in view, not only the page being shown. */
  allRows: readonly GridRow[];
  /** The Question to show, or null while the sheet is closed. */
  questionId: string | null;
  onClose: () => void;
}

/** One Question in full: how the answers split and who gave each, or every written answer. */
export function QuestionResultsSheet({ questions, summaries, allRows, questionId, onClose }: QuestionResultsSheetProps) {
  const shownId = useLastShown(questionId);
  const index = questions.findIndex((question) => question.id === shownId);
  const question = index === -1 ? undefined : questions[index];
  const summary = summaries.find((candidate) => candidate.questionId === shownId);

  return (
    <Sheet open={questionId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {question !== undefined && summary !== undefined && (
          <>
            <SheetHeader className="border-b border-forest/10 pe-12 text-start">
              <SheetTitle className="break-words text-lg font-bold leading-snug">
                {index + 1}. {question.text}
              </SheetTitle>
              <SheetDescription className="text-[13.5px]">
                {joinDot([KIND_META[question.kind].label, question.required ? "" : "לא חובה", answeredLine(summary)])}
              </SheetDescription>
            </SheetHeader>
            <div className="p-4">
              {summary.answered === 0 && (
                <p className="text-sm text-muted-foreground">עוד אף אחד לא ענה על השאלה הזאת</p>
              )}
              {summary.answered > 0 && summary.kind === "text" && <WrittenAnswers texts={summary.texts} />}
              {summary.answered > 0 && summary.kind !== "text" && (
                <>
                  <Distribution question={question} summary={summary} />
                  <WhoAnswered question={question} summary={summary} rows={allRows} />
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PersonLink({ profileId, fullName }: { profileId: string; fullName: string }) {
  return (
    <Link href={`/admin/users/${profileId}`} className="font-semibold underline-offset-4 hover:underline">
      {displayName(fullName)}
    </Link>
  );
}

function WhoAnswered({ question, summary, rows }: { question: SurveyQuestion; summary: QuestionSummary; rows: readonly GridRow[] }) {
  return (
    <div className="mt-6 space-y-5">
      {answerGroups(question, summary, rows).map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h3 className="break-words text-sm font-bold">
            {group.label} <span className="font-medium text-muted-foreground">{group.people.length}</span>
          </h3>
          <ul className="mt-1 divide-y divide-forest/10">
            {group.people.map((person) => (
              <li key={person.profileId} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2.5 text-sm">
                <PersonLink {...person} />
                <span className="text-[13px] text-muted-foreground">{branchYearText(person.branchNames, person.birthYear)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Every written answer, newest first, with who wrote it, from where and when. */
function WrittenAnswers({ texts }: { texts: readonly TextAnswer[] }) {
  return (
    <ul className="divide-y divide-forest/10">
      {texts.map((answer) => (
        <li key={answer.profileId} className="py-3 first:pt-0">
          <p className="whitespace-pre-line break-words text-[15px] leading-relaxed">{answer.text}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            <PersonLink {...answer} />
            {" · "}
            {joinDot([branchYearText(answer.branchNames, answer.birthYear), israelDayMonth(answer.submittedAt)])}
          </p>
        </li>
      ))}
    </ul>
  );
}
