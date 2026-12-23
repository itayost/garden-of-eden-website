import { Fragment } from "react";

import type { GridRow } from "../../lib/report";
import { sentAtText } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { AnswerCell } from "./AnswerCell";
import { PersonBlock } from "./PersonBlock";

interface PhoneCardsProps {
  questions: readonly SurveyQuestion[];
  rows: readonly GridRow[];
  onOpenRow: (row: GridRow) => void;
}

/** The grid on a phone: a card per Trainee, the answers listed by Question number. */
export function PhoneCards({ questions, rows, onOpenRow }: PhoneCardsProps) {
  return (
    <div className="divide-y divide-forest/10 border-t border-forest/10">
      {rows.map((row) => (
        <article key={row.profileId} className="px-4 py-3">
          <button
            type="button"
            onClick={() => onOpenRow(row)}
            className="mb-2 flex min-h-11 w-full items-center justify-between gap-3 rounded-md text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <PersonBlock fullName={row.fullName} branchNames={row.branchNames} birthYear={row.birthYear} />
            <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{sentAtText(row.submittedAt)}</span>
            <span className="sr-only">, לתשובות המלאות</span>
          </button>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1">
            {questions.map((question, index) => (
              <Fragment key={question.id}>
                <dt className="text-sm tabular-nums text-muted-foreground">
                  <span className="sr-only">שאלה </span>
                  {index + 1}.
                </dt>
                <dd>
                  <AnswerCell cell={row.answers[question.id]} />
                </dd>
              </Fragment>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}
