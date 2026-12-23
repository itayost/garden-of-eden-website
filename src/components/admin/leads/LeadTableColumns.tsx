"use client";

import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge } from "./LeadStatusBadge";
import { LeadTabBadge } from "./LeadTabBadge";
import { formatRelativeTime } from "@/lib/utils/date";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { RegisteredBadge } from "@/features/lead-trainees/components/RegisteredBadge";
import type { Lead } from "@/types/leads";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("he-IL");
}

function truncate(value: string | null, max = 40): string {
  if (!value) return "";
  return value.length > max ? value.slice(0, max) + "…" : value;
}

interface GetLeadColumnsOptions {
  showPaidIndicator: boolean;
  /** The leads that have a trainee on the site. */
  registeredLeadIds: ReadonlySet<string>;
}

export function getLeadColumns({ showPaidIndicator, registeredLeadIds }: GetLeadColumnsOptions): ColumnDef<Lead>[] {
  const cols: ColumnDef<Lead>[] = [];

  if (showPaidIndicator) {
    cols.push({
      id: "paid",
      header: "שולם",
      cell: ({ row }) => {
        const paid = (row.original.payment ?? 0) > 0;
        return paid ? (
          <CheckCircle2 className="h-4 w-4 text-success" aria-label="שולם" />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground" aria-label="לא שולם" />
        );
      },
      enableSorting: false,
    });
  }

  cols.push(
    {
      accessorKey: "name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          שם
          <ArrowUpDown className="mr-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2">
          {row.original.name}
          {registeredLeadIds.has(row.original.id) && <RegisteredBadge />}
        </span>
      ),
    },
    {
      id: "tab",
      header: "טאב",
      cell: ({ row }) => <LeadTabBadge tab={row.original.tab ?? null} />,
      enableSorting: false,
    },
    {
      accessorKey: "phone",
      header: "טלפון",
      cell: ({ row }) => (
        <CallLink
          target={{ kind: "lead", leadId: row.original.id }}
          phone={row.original.phone}
          contactName={row.original.name}
        />
      ),
      enableSorting: false,
    },
    {
      accessorKey: "preferred_location",
      header: "איפה נוח",
      cell: ({ row }) => row.original.preferred_location || "—",
      enableSorting: false,
    },
    {
      accessorKey: "club",
      header: "מועדון",
      cell: ({ row }) => row.original.club || "—",
      enableSorting: false,
    },
    {
      accessorKey: "birth_year",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          שנתון
          <ArrowUpDown className="mr-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => row.original.birth_year ?? "—",
    },
    {
      accessorKey: "additional_info",
      header: "מידע נוסף",
      cell: ({ row }) => (
        <span className="text-muted-foreground" title={row.original.additional_info ?? undefined}>
          {truncate(row.original.additional_info) || "—"}
        </span>
      ),
      enableSorting: false,
    },
    {
      id: "assigned_trainer",
      header: "משוייך למאמן",
      cell: ({ row }) => row.original.assigned_trainer?.full_name || "—",
      enableSorting: false,
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          סטטוס
          <ArrowUpDown className="mr-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <LeadStatusBadge status={row.getValue("status")} />,
    },
    {
      accessorKey: "note",
      header: "הערות",
      cell: ({ row }) => (
        <span className="text-muted-foreground" title={row.original.note ?? undefined}>
          {truncate(row.original.note) || "—"}
        </span>
      ),
      enableSorting: false,
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          תאריך
          <ArrowUpDown className="mr-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => formatDate(row.getValue("created_at")),
    },
    {
      accessorKey: "updated_at",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          עדכון אחרון
          <ArrowUpDown className="mr-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {formatRelativeTime(row.getValue("updated_at"))}
        </span>
      ),
    }
  );

  return cols;
}
