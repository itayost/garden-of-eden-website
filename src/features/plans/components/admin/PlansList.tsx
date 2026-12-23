"use client";

import { Banknote } from "lucide-react";
import { LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { SimpleTablePagination } from "@/components/admin/TablePagination";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { StateChip } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateYear } from "@/lib/utils/iso-date";
import { planMarks, planNote, type PlanListRow } from "../../lib/plan-list";

export const PLANS_PAGE_SIZE = 20;

export const planRowId = (profileId: string) => `plan-${profileId}`;

interface PlansListProps {
  /** The rows of every page, sorted. */
  rows: readonly PlanListRow[];
  page: number;
  onPageChange: (page: number) => void;
  shownId: string | null;
  today: string;
  onOpen: (row: PlanListRow) => void;
  onPay: (row: PlanListRow) => void;
}

/** A row per trainee: a table on a computer, on a phone rows with a call and a payment button. */
export function PlansList({ rows, page, onPageChange, shownId, today, onOpen, onPay }: PlansListProps) {
  if (rows.length === 0) return <p className={LIST_EMPTY_CLASS}>אין מסלולים להצגה</p>;
  const onPage = rows.slice(page * PLANS_PAGE_SIZE, (page + 1) * PLANS_PAGE_SIZE);

  return (
    <>
      <Table className={cn("hidden xl:table", LIST_TABLE_CLASS)}>
        <TableHeader>
          <TableRow>
            <TableHead>חניך / הורה</TableHead>
            <TableHead>מסלול</TableHead>
            <TableHead>נותרו</TableHead>
            <TableHead>בתוקף עד</TableHead>
            <TableHead className="w-16">
              <span className="sr-only">תשלום</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {onPage.map((row) => (
            <TableRow
              key={row.profileId}
              data-state={row.profileId === shownId ? "selected" : undefined}
              className="cursor-pointer data-[state=selected]:bg-chip"
              onClick={() => onOpen(row)}
            >
              <TableCell>
                <button
                  type="button"
                  className="rounded text-start font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(row);
                  }}
                >
                  {row.traineeName}
                </button>
                <Parent row={row} />
              </TableCell>
              <TableCell className="whitespace-normal">{row.product.name_he}</TableCell>
              <TableCell>
                <Left row={row} />
              </TableCell>
              <TableCell className="whitespace-normal py-2">
                <div className="font-semibold tabular-nums">{shortDateYear(row.shown.endsOn)}</div>
                <Marks row={row} className="mt-1" />
                <Note row={row} today={today} />
              </TableCell>
              <TableCell>
                <PayButton row={row} onPay={onPay} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ul className="divide-y divide-forest/10 xl:hidden">
        {onPage.map((row) => (
          <li
            key={row.profileId}
            id={planRowId(row.profileId)}
            className={cn("flex items-center gap-2 pe-3.5", row.profileId === shownId && "lg:bg-chip")}
          >
            <PhoneRow row={row} today={today} onOpen={() => onOpen(row)} />
            <CallLink variant="icon" target={null} phone={row.guardianPhone} contactName={row.guardianName ?? row.traineeName} />
            <PayButton row={row} onPay={onPay} />
          </li>
        ))}
      </ul>

      <div className="border-t border-forest/10 px-2">
        <SimpleTablePagination
          totalItems={rows.length}
          pageSize={PLANS_PAGE_SIZE}
          currentPage={page}
          onPageChange={onPageChange}
          itemLabel="מסלולים"
        />
      </div>
    </>
  );
}

/** The parent's name and number, which calls; opening the row is the rest of it. */
export function Parent({ row }: { row: Pick<PlanListRow, "guardianName" | "guardianPhone" | "traineeName"> }) {
  if (!row.guardianName && !row.guardianPhone) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-muted-foreground">
      {row.guardianName}
      {row.guardianName && row.guardianPhone && <span aria-hidden="true">·</span>}
      {row.guardianPhone && (
        <CallLink
          target={null}
          phone={row.guardianPhone}
          contactName={row.guardianName ?? row.traineeName}
          className="font-normal text-muted-foreground underline decoration-forest/30 [&_svg]:hidden"
        />
      )}
    </div>
  );
}

function Left({ row }: { row: PlanListRow }) {
  const { sessionsLeft } = row.shown;
  if (sessionsLeft === null) return <span className="text-muted-foreground">לפי זמן</span>;
  return <span className="font-bold tabular-nums">{sessionsLeft}</span>;
}

function Marks({ row, className }: { row: PlanListRow; className?: string }) {
  const marks = planMarks(row);
  if (marks.length === 0) return null;
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {marks.map(({ text, tone }) => (
        <StateChip key={text} tone={tone}>
          {text}
        </StateChip>
      ))}
    </span>
  );
}

function Note({ row, today }: { row: PlanListRow; today: string }) {
  const note = planNote(row, today);
  return note && <div className="mt-0.5 text-[13px] text-muted-foreground">{note}</div>;
}

function PayButton({ row, onPay }: { row: PlanListRow; onPay: (row: PlanListRow) => void }) {
  return (
    <Button
      variant="outline"
      className="size-11 shrink-0 rounded-xl px-0 has-[>svg]:px-0 xl:size-10"
      aria-label={`רישום תשלום ל${row.traineeName}`}
      title="רישום תשלום"
      onClick={(e) => {
        e.stopPropagation();
        onPay(row);
      }}
    >
      <Banknote aria-hidden="true" />
    </Button>
  );
}

function PhoneRow({ row, today, onOpen }: { row: PlanListRow; today: string; onOpen: () => void }) {
  const { sessionsLeft, endsOn } = row.shown;
  const note = planNote(row, today);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-w-0 flex-1 py-3 ps-3.5 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-[15px] font-bold">{row.traineeName}</span>
        <Marks row={row} />
      </span>
      <span className="mt-0.5 block text-[13.5px]">
        {row.product.name_he}
        {sessionsLeft !== null && `, נותרו ${sessionsLeft}`}
      </span>
      <span className="block text-[13px] tabular-nums text-muted-foreground">
        עד {shortDateYear(endsOn)}
        {note && ` · ${note}`}
      </span>
    </button>
  );
}
