import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { NeedsLook } from "@/components/admin/lists/NeedsLook";
import { BrandProgress } from "@/components/ui/brand-progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { audienceText } from "../../lib/format";
import { surveyTiming } from "../../lib/list-view";
import type { SurveyListRow } from "../../lib/queries";

/** A draft has no results yet, so it opens in the builder. */
function rowHref(row: SurveyListRow): string {
  return row.state === "draft" ? `/admin/surveys/${row.id}/edit` : `/admin/surveys/${row.id}`;
}

const wasSent = (row: SurveyListRow) => row.state === "open" || row.state === "ended";

/** How many of the Trainees who saw the Survey answered it; nothing before it opened. */
function Answered({ row, bar }: { row: SurveyListRow; bar?: boolean }) {
  if (!wasSent(row)) return null;
  if (row.seen === 0) return <span className="text-muted-foreground">עוד אף אחד לא ראה</span>;
  const text = `${row.answered} מ-${row.seen} שראו`;
  if (!bar) return <span className="tabular-nums">{text}</span>;
  return (
    <span className="flex items-center gap-2.5">
      <BrandProgress value={row.answered} max={row.seen} size="sm" className="max-w-28" label={`ענו ${text}`} />
      <span className="shrink-0 whitespace-nowrap tabular-nums">{text}</span>
    </span>
  );
}

/** Where the Survey stands; the only colour in the list is on one about to close. */
function Timing({ row, today }: { row: SurveyListRow; today: string }) {
  const { text, tone } = surveyTiming(row, today);
  if (tone === "soon") return <NeedsLook className="text-sm">{text}</NeedsLook>;
  return <span className={cn(tone === "past" && "text-muted-foreground")}>{text}</span>;
}

function TitleLink({ row, children }: { row: SurveyListRow; children?: React.ReactNode }) {
  const audience = audienceText(row.branchNames, row.birthYears);
  return (
    // The link's ::after covers the whole row, so the row is the click target.
    <Link
      href={rowHref(row)}
      className="block min-w-0 leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring"
    >
      <span className="block break-words font-semibold">{row.title}</span>
      {audience !== "" && <span className="block text-[13px] text-muted-foreground">{audience}</span>}
      {children}
    </Link>
  );
}

/** One row per Survey: who it went to, how many of those who saw it answered, and where it stands. */
export function SurveyListTable({ rows, today }: { rows: readonly SurveyListRow[]; today: string }) {
  return (
    <>
      <Table className={cn(LIST_TABLE_CLASS, "hidden lg:table")}>
        <TableHeader>
          <TableRow>
            <TableHead>סקר</TableHead>
            <TableHead className="w-[28%]">ענו</TableHead>
            <TableHead className="w-[19%]">מצב</TableHead>
            <TableHead className="w-[15%]">נכתב על ידי</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} className="relative">
              <TableCell className="whitespace-normal">
                <TitleLink row={row} />
              </TableCell>
              <TableCell>
                <Answered row={row} bar />
              </TableCell>
              <TableCell className="whitespace-normal">
                <Timing row={row} today={today} />
              </TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">{row.writerName}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ul className="divide-y divide-forest/10 border-t border-forest/10 lg:hidden">
        {rows.map((row) => (
          <li key={row.id} className="relative flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <TitleLink row={row}>
                <span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                  <Timing row={row} today={today} />
                  <Answered row={row} />
                </span>
              </TitleLink>
            </div>
            <ChevronLeft aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </li>
        ))}
      </ul>
    </>
  );
}
