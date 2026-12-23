import Link from "next/link";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { CARD_LINK_CLASS } from "@/features/player-page/components/PlayerCard";
import { addDays, shortDate } from "@/lib/utils/iso-date";
import { cn } from "@/lib/utils";
import { hasLeftQueue } from "../../lib/delivery-status";
import type { QueueRow } from "../../lib/queries/queue";
import { queueHref, type QueueLocation } from "../../lib/queue-view";
import { reportWeekLabel } from "../../lib/report-week";
import { DeliveryLine, ReportChip } from "./Delivery";
import { queueRowId } from "./row-id";

interface QueueListProps {
  rows: readonly QueueRow[];
  /** The week, branch and filter in view; a row adds ?report=. */
  location: QueueLocation & { week: string };
  selectedId: string | null;
  /** Off for a caller of one branch, or while one is picked. */
  showBranch: boolean;
  emptyText: string;
}

const LINE_CLASS = "truncate text-[13px] text-muted-foreground";

/** What a row says besides its name: why it stopped, else what the week had. */
function rowWords(row: QueueRow): string | null {
  if (row.status === "held" && row.holdReasons.length > 0) return row.holdReasons[0].text;
  if (row.kind === "missed_you") return "עוד לא נשלחה";
  return row.writtenAt === null ? "הטקסט עוד לא נכתב" : row.trainings;
}

/** The second line: the branch and why it stopped, or whether it reached the family. */
function RowLine({ row, showBranch }: { row: QueueRow; showBranch: boolean }) {
  if (hasLeftQueue(row.delivery)) return <DeliveryLine delivery={row.delivery} />;
  const parts = [
    showBranch ? row.branchNames.join(", ") : null,
    rowWords(row),
    row.newData ? "נוספו נתונים" : null,
    row.editRatio === null ? null : "נערך",
  ];
  return <span className={LINE_CLASS}>{parts.filter(Boolean).join(" · ")}</span>;
}

/** "לא הגיעו 3 שבועות": the last training and the way to the trainee page; there is no report to open. */
function AbsentRow({ row, weekStart, showBranch }: { row: QueueRow; weekStart: string; showBranch: boolean }) {
  const last = row.lastTrainedOn
    ? `אימון אחרון ${shortDate(row.lastTrainedOn)}`
    : `אימון אחרון בשבוע ${reportWeekLabel(addDays(weekStart, -28))}`;
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold">{row.fullName}</p>
        <p className={LINE_CLASS}>{[showBranch ? row.branchNames.join(", ") : null, last].filter(Boolean).join(" · ")}</p>
      </div>
      <Link href={`/admin/users/${row.traineeId}`} className={cn(CARD_LINK_CLASS, "shrink-0")}>
        לדף המתאמן
      </Link>
    </li>
  );
}

/** The rows of the filter in view. A row opens its report beside the list, or in its place on a phone. */
export function QueueList({ rows, location, selectedId, showBranch, emptyText }: QueueListProps) {
  if (rows.length === 0) return <p className={cn(LIST_CARD_CLASS, LIST_EMPTY_CLASS)}>{emptyText}</p>;
  return (
    <ul className={cn(LIST_CARD_CLASS, "divide-y divide-forest/10")}>
      {rows.map((row) =>
        row.kind === "absent" ? (
          <AbsentRow key={row.id} row={row} weekStart={location.week} showBranch={showBranch} />
        ) : (
          <li key={row.id} id={queueRowId(row.id)}>
            <Link
              href={queueHref({ ...location, report: row.id })}
              replace
              scroll={false}
              aria-current={row.id === selectedId ? "true" : undefined}
              className={cn(
                "flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5 outline-none ring-inset transition-colors hover:bg-chip/40 focus-visible:ring-[3px] focus-visible:ring-ring",
                row.id === selectedId && "rounded-2xl ring-2 ring-forest",
              )}
            >
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-[15px] font-bold">{row.fullName}</span>
                <RowLine row={row} showBranch={showBranch} />
              </span>
              <ReportChip status={row.status} delivery={row.delivery} exceptionsOnly />
            </Link>
          </li>
        ),
      )}
    </ul>
  );
}
