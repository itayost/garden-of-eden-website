import { LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import type { ReportSegment, SurveyReport } from "../../lib/report";
import { clampPage, pageSlice } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { AnswerGrid } from "./AnswerGrid";
import { PeopleList } from "./PeopleList";
import { ResultsPager } from "./ResultsPager";

interface ResultsBodyProps {
  report: SurveyReport;
  questions: readonly SurveyQuestion[];
  segment: ReportSegment;
  /** The 1-based page the address asks for; a page past the end shows the last one. */
  page: number;
  /** A branch or birth-year filter is on, so an empty slice is not "nobody answered". */
  narrowed: boolean;
}

const NOBODY = <p className={LIST_EMPTY_CLASS}>אין כאן אף אחד</p>;
export const NOBODY_ANSWERED = <p className={LIST_EMPTY_CLASS}>עוד אף אחד לא ענה</p>;

/** What the segment chips switch: the answers Trainee by Trainee, or one of the two lists without answers. */
export function ResultsBody({ report, questions, segment, page, narrowed }: ResultsBodyProps) {
  if (segment === "answered") {
    // Inside a branch or birth-year slice, the Survey may well have answers elsewhere.
    if (report.totals.answered === 0 && !narrowed) return NOBODY_ANSWERED;
    // Also when answers exist but the name search matched none of them.
    if (report.rowCount === 0) return NOBODY;
    return (
      <AnswerGrid
        questions={questions}
        summaries={report.questions}
        rows={report.rows}
        allRows={report.allRows}
        rowCount={report.rowCount}
        page={clampPage(page, report.rowCount)}
      />
    );
  }
  const rows = segment === "seen" ? report.seenNotAnswered : report.unseen;
  if (rows.length === 0) return NOBODY;
  return (
    <>
      <PeopleList rows={pageSlice(rows, page)} showSeenDate={segment === "seen"} />
      <ResultsPager total={rows.length} page={clampPage(page, rows.length)} />
    </>
  );
}
