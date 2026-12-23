"use client";

import { useState } from "react";

import type { GridRow, QuestionSummary } from "../../lib/report";
import type { SurveyQuestion } from "../../lib/types";
import { GridTable } from "./GridTable";
import { PhoneCards } from "./PhoneCards";
import { QuestionResultsSheet } from "./QuestionResultsSheet";
import { ResponseSheet } from "./ResponseSheet";
import { ResultsPager } from "./ResultsPager";

interface AnswerGridProps {
  questions: readonly SurveyQuestion[];
  summaries: readonly QuestionSummary[];
  /** The current page of Responses. */
  rows: readonly GridRow[];
  /** Every Response in view, for a Question's full results. */
  allRows: readonly GridRow[];
  /** How many Responses match the search, for the pager. */
  rowCount: number;
  /** The 1-based page being shown. */
  page: number;
}

/**
 * The answers Trainee by Trainee: a table on a computer, a card each on a
 * phone. A Question header opens that Question's full results and a row opens
 * that Trainee's Response; both are sheets over the page.
 */
export function AnswerGrid({ questions, summaries, rows, allRows, rowCount, page }: AnswerGridProps) {
  const [questionId, setQuestionId] = useState<string | null>(null);
  const [row, setRow] = useState<GridRow | null>(null);

  return (
    <>
      <div className="hidden lg:block">
        <GridTable questions={questions} rows={rows} onOpenQuestion={setQuestionId} onOpenRow={setRow} />
      </div>
      <div className="lg:hidden">
        <PhoneCards questions={questions} rows={rows} onOpenRow={setRow} />
      </div>
      <ResultsPager total={rowCount} page={page} />
      <QuestionResultsSheet
        questions={questions}
        summaries={summaries}
        allRows={allRows}
        questionId={questionId}
        onClose={() => setQuestionId(null)}
      />
      <ResponseSheet questions={questions} row={row} onClose={() => setRow(null)} />
    </>
  );
}
