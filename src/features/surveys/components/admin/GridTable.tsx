import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { GridRow } from "../../lib/report";
import { sentAtText } from "../../lib/results-view";
import type { SurveyQuestion } from "../../lib/types";
import { AnswerCell } from "./AnswerCell";
import { PersonBlock } from "./PersonBlock";

/**
 * Cells carry their own top border: the table is `border-separate` so the
 * pinned column can stick, and a separated table draws no row borders.
 */
const CELL = "border-t border-forest/10 px-3 py-2.5 align-top whitespace-normal";
const PINNED = "sticky start-0 z-10 min-w-[180px] bg-card ps-4";
const HEAD = "h-auto align-bottom text-[13px] font-medium leading-snug text-muted-foreground";
const QUESTION_COLUMN = "min-w-[150px] max-w-[260px]";

interface GridTableProps {
  questions: readonly SurveyQuestion[];
  rows: readonly GridRow[];
  onOpenQuestion: (questionId: string) => void;
  onOpenRow: (row: GridRow) => void;
}

function ResponseRow({
  row,
  questions,
  onOpen,
}: {
  row: GridRow;
  questions: readonly SurveyQuestion[];
  onOpen: () => void;
}) {
  const cell = cn(CELL, "group-hover:bg-paper");
  return (
    // The name is the keyboard stop; its click bubbles up to the row.
    <TableRow className="group cursor-pointer border-0 hover:bg-transparent" onClick={onOpen}>
      <TableCell className={cn(CELL, PINNED, "group-hover:bg-paper")}>
        <button
          type="button"
          className="block w-full rounded-md text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          <PersonBlock fullName={row.fullName} branchNames={row.branchNames} birthYear={row.birthYear} />
          <span className="sr-only">, לתשובות המלאות</span>
        </button>
      </TableCell>
      {questions.map((question) => (
        <TableCell key={question.id} className={cell}>
          <AnswerCell cell={row.answers[question.id]} clamp />
        </TableCell>
      ))}
      <TableCell className={cn(cell, "pe-4 text-[13px] tabular-nums whitespace-nowrap text-muted-foreground")}>
        {sentAtText(row.submittedAt)}
      </TableCell>
    </TableRow>
  );
}

/** The computer's grid: the Trainee column pinned, then a column per Question. */
export function GridTable({ questions, rows, onOpenQuestion, onOpenRow }: GridTableProps) {
  return (
    <Table className="border-separate border-spacing-0">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={cn(CELL, PINNED, HEAD)}>חניך</TableHead>
          {questions.map((question, index) => (
            <TableHead key={question.id} className={cn(CELL, QUESTION_COLUMN, HEAD)}>
              <button
                type="button"
                onClick={() => onOpenQuestion(question.id)}
                className="block w-full rounded text-start underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {index + 1}. {question.text}
                <span className="sr-only">, לתוצאות המלאות של השאלה</span>
              </button>
            </TableHead>
          ))}
          <TableHead className={cn(CELL, HEAD, "pe-4")}>נשלח</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <ResponseRow key={row.profileId} row={row} questions={questions} onOpen={() => onOpenRow(row)} />
        ))}
      </TableBody>
    </Table>
  );
}
