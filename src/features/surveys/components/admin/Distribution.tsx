import { distributionRows } from "../../lib/results-view";
import type { QuestionSummary } from "../../lib/report";
import type { SurveyQuestion } from "../../lib/types";

const MULTI_CHOICE_NOTE = "אפשר היה לבחור כמה תשובות, ולכן האחוזים מסתכמים ביותר מ-100%.";

/** How the answers of a rating or a choice split: a bar for each, its count and its share. */
export function Distribution({ question, summary }: { question: SurveyQuestion; summary: QuestionSummary }) {
  return (
    <>
      <ul className="space-y-2.5">
        {distributionRows(question, summary).map((row) => (
          <li
            key={row.key}
            className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_4.75rem] items-center gap-3 text-sm leading-snug lg:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_4.75rem]"
          >
            <span className="break-words">{row.label}</span>
            <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-chip">
              <span className="block h-full rounded-full bg-forest" style={{ inlineSize: `${row.pct}%` }} />
            </span>
            <span className="tabular-nums">
              {row.count} <span className="text-muted-foreground">· {row.pct}%</span>
            </span>
          </li>
        ))}
      </ul>
      {summary.kind === "multi_choice" && <p className="mt-3 text-[13px] text-muted-foreground">{MULTI_CHOICE_NOTE}</p>}
    </>
  );
}
