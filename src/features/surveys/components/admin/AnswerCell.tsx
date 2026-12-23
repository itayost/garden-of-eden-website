import { cn } from "@/lib/utils";
import type { CellAnswer } from "../../lib/report";

interface AnswerCellProps {
  /** Undefined when the Question was skipped. */
  cell: CellAnswer | undefined;
  /** Free text is cut to two lines in the grid and shown whole everywhere else. */
  clamp?: boolean;
}

/** One answer in words: "4 מ-5", what was chosen, what was written, or "לא ענה" when skipped. */
export function AnswerCell({ cell, clamp = false }: AnswerCellProps) {
  if (cell === undefined) return <span className="text-sm text-muted-foreground">לא ענה</span>;
  if (cell.rating !== null) return <span className="text-sm tabular-nums">{cell.rating} מ-5</span>;
  if (cell.text !== null) {
    return (
      <span className={cn("whitespace-pre-line break-words text-sm", clamp && "line-clamp-2 max-w-[280px]")}>
        {cell.text}
      </span>
    );
  }
  return <span className="break-words text-sm">{cell.optionLabels.join(", ")}</span>;
}
