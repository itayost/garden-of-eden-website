"use client";

import { useMemo } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { LIST_EMPTY_CLASS, LIST_TABLE_CLASS } from "@/components/admin/lists/list-styles";
import { ariaSort } from "@/components/admin/lists/SortHeader";
import { TablePagination } from "@/components/admin/TablePagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { RegisteredBadge } from "@/features/lead-trainees/components/RegisteredBadge";
import { leadAbout, leadAmount } from "@/lib/leads/lead-list";
import { shortDateIn } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import { cn } from "@/lib/utils";
import type { Lead } from "@/types/leads";
import { LeadStatusBadge } from "./LeadStatusBadge";
import { getLeadColumns } from "./LeadTableColumns";

export const leadRowId = (id: string) => `lead-${id}`;

interface UseLeadTableOptions {
  leads: Lead[];
  registered: ReadonlySet<string>;
  today: string;
  onOpen: (lead: Lead) => void;
  sorting: SortingState;
  onSortingChange: React.Dispatch<React.SetStateAction<SortingState>>;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
}

/** On a small computer these wait for a wider screen: the lead's card beside the list has them. */
const WIDE_ONLY_COLUMNS: ReadonlySet<string> = new Set(["assigned_trainer", "created_at", "updated_at"]);
const wideOnly = (columnId: string) => (WIDE_ONLY_COLUMNS.has(columnId) ? "max-xl:hidden" : undefined);

/** The sorted, paged leads. The page is kept when a lead changes, so the list never jumps to its start. */
export function useLeadTable({
  leads,
  registered,
  today,
  onOpen,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
}: UseLeadTableOptions) {
  const columns = useMemo(() => getLeadColumns({ registered, today, onOpen }), [registered, today, onOpen]);
  const lastPage = Math.max(0, Math.ceil(leads.length / pagination.pageSize) - 1);
  // eslint-disable-next-line react-hooks/incompatible-library
  return useReactTable({
    data: leads,
    columns,
    state: { sorting, pagination: { ...pagination, pageIndex: Math.min(pagination.pageIndex, lastPage) } },
    onSortingChange,
    onPaginationChange,
    autoResetPageIndex: false,
    getRowId: (lead) => lead.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
}

interface LeadListProps {
  table: ReturnType<typeof useLeadTable>;
  shownId: string | null;
  registered: ReadonlySet<string>;
  today: string;
  onOpen: (lead: Lead) => void;
}

/** The leads: a table on a computer, rows with a call button on a phone. */
export function LeadList({ table, shownId, registered, today, onOpen }: LeadListProps) {
  const rows = table.getRowModel().rows;
  if (rows.length === 0) return <p className={LIST_EMPTY_CLASS}>לא נמצאו לידים</p>;

  return (
    <>
      <Table className={cn("hidden lg:table [&_td]:!px-2.5 [&_th]:!px-2.5", LIST_TABLE_CLASS)}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  aria-sort={ariaSort(header.column)}
                  className={wideOnly(header.column.id)}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              data-state={row.id === shownId ? "selected" : undefined}
              className="cursor-pointer data-[state=selected]:bg-chip"
              onClick={() => onOpen(row.original)}
            >
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={wideOnly(cell.column.id)}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <ul className="divide-y divide-forest/10 lg:hidden">
        {rows.map(({ original: lead }) => (
          <li key={lead.id} id={leadRowId(lead.id)} className="flex items-center gap-3 pe-3.5">
            <PhoneRow lead={lead} registered={registered.has(lead.id)} today={today} onOpen={() => onOpen(lead)} />
            <CallLink
              variant="icon"
              target={{ kind: "lead", leadId: lead.id }}
              phone={lead.phone}
              contactName={lead.name}
            />
          </li>
        ))}
      </ul>

      <div className="border-t border-forest/10 px-2">
        <TablePagination table={table} showPageSize />
      </div>
    </>
  );
}

/** The call link sits beside this button, never inside it: a tap on it must not open the lead. */
function PhoneRow({
  lead,
  registered,
  today,
  onOpen,
}: {
  lead: Lead;
  registered: boolean;
  today: string;
  onOpen: () => void;
}) {
  const amount = leadAmount(lead);
  const place = lead.preferred_location && `נוח: ${lead.preferred_location}`;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="min-w-0 flex-1 py-2.5 ps-3.5 text-start leading-snug outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 truncate text-[15px] font-bold">{lead.name}</span>
        <LeadStatusBadge status={lead.status} />
        {registered && <RegisteredBadge />}
        {amount !== null && (
          <span className="text-[13px] font-medium tabular-nums text-done-ink">₪{amount.toLocaleString("en-US")}</span>
        )}
      </span>
      <span className="mt-0.5 block text-[13px] text-muted-foreground">
        {[leadAbout(lead), place].filter(Boolean).join(" · ")}
      </span>
      <span className="block text-[13px] tabular-nums text-muted-foreground">
        נוצר {shortDateIn(israelDateStr(lead.created_at), today)} · {lead.assigned_trainer?.full_name || "ללא שיוך"}
      </span>
    </button>
  );
}
