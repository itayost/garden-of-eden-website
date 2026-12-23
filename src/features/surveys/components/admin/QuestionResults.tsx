"use client";

import { useState } from "react";

import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { joinDot } from "../../lib/format";
import type { GridRow, QuestionSummary, TextAnswer } from "../../lib/report";
import { answeredLine, displayName } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { Distribution } from "./Distribution";
import { KIND_META } from "./kind-meta";
import { QuestionResultsSheet } from "./QuestionResultsSheet";

/** How many written answers a Question shows before the way to all of them. */
const TEXTS_SHOWN = 3;

interface QuestionResultsProps {
  questions: readonly SurveyQuestion[];
  summaries: readonly QuestionSummary[];
  /** Every Response in view, for who answered what. */
  allRows: readonly GridRow[];
}

/** The results Question by Question: bars for ratings and choices, the newest written answers for free text. */
export function QuestionResults({ questions, summaries, allRows }: QuestionResultsProps) {
  const [questionId, setQuestionId] = useState<string | null>(null);

  return (
    <section className={LIST_CARD_CLASS} aria-labelledby="answers-heading">
      <h2 id="answers-heading" className="px-4 pb-3.5 pt-4 text-lg font-bold lg:px-5">
        תשובות
      </h2>
      <ol>
        {questions.map((question, index) => {
          const summary = summaries.find((candidate) => candidate.questionId === question.id);
          return (
            summary !== undefined && (
              <QuestionBlock
                key={question.id}
                question={question}
                number={index + 1}
                summary={summary}
                onOpen={() => setQuestionId(question.id)}
              />
            )
          );
        })}
      </ol>
      <QuestionResultsSheet
        questions={questions}
        summaries={summaries}
        allRows={allRows}
        questionId={questionId}
        onClose={() => setQuestionId(null)}
      />
    </section>
  );
}

function QuestionBlock({
  question,
  number,
  summary,
  onOpen,
}: {
  question: SurveyQuestion;
  number: number;
  summary: QuestionSummary;
  onOpen: () => void;
}) {
  return (
    <li className="border-t border-forest/10 p-4 lg:p-5">
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-bold leading-snug">
            {number}. {question.text}
          </h3>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            {joinDot([KIND_META[question.kind].label, question.required ? "" : "לא חובה", answeredLine(summary)])}
          </p>
        </div>
        {summary.kind !== "text" && summary.answered > 0 && (
          <button type="button" onClick={onOpen} className={cn(CARD_LINK_CLASS, "shrink-0 max-lg:-my-2.5")} aria-label={`מי ענה מה בשאלה ${number}`}>
            מי ענה מה
          </button>
        )}
      </div>
      <QuestionAnswers question={question} summary={summary} onOpen={onOpen} />
    </li>
  );
}

function QuestionAnswers({ question, summary, onOpen }: { question: SurveyQuestion; summary: QuestionSummary; onOpen: () => void }) {
  if (summary.answered === 0) {
    return <p className="text-sm text-muted-foreground">עוד אף אחד לא ענה על השאלה הזאת</p>;
  }
  if (summary.kind !== "text") return <Distribution question={question} summary={summary} />;
  return (
    <div className="space-y-2.5">
      {summary.texts.slice(0, TEXTS_SHOWN).map((answer) => (
        <WrittenAnswer key={answer.profileId} answer={answer} />
      ))}
      {summary.texts.length > TEXTS_SHOWN && (
        <button type="button" onClick={onOpen} className={CARD_LINK_CLASS}>
          כל {summary.texts.length} התשובות
        </button>
      )}
    </div>
  );
}

function WrittenAnswer({ answer }: { answer: TextAnswer }) {
  return (
    <p className="whitespace-pre-line break-words rounded-xl bg-chip px-3.5 py-2.5 text-[14.5px] leading-normal">
      {answer.text}
      <span className="text-muted-foreground"> · {displayName(answer.fullName)}</span>
    </p>
  );
}
