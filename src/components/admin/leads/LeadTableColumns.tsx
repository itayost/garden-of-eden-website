"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { SortHeader } from "@/components/admin/lists/SortHeader";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import { RegisteredBadge } from "@/features/lead-trainees/components/RegisteredBadge";
import { leadAbout, leadAmount } from "@/lib/leads/lead-list";
import { formatRelativeTime } from "@/lib/utils/date";
import { daysBetween, shortDateIn } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { Lead } from "@/types/leads";
import { LeadStatusBadge } from "./LeadStatusBadge";

interface LeadColumnsOptions {
  /** The leads that have a trainee on the site. */
  registered: ReadonlySet<string>;
  today: string;
  onOpen: (lead: Lead) => void;
}

export function getLeadColumns({ registered, today, onOpen }: LeadColumnsOptions): ColumnDef<Lead>[] {
  return [
    {
      accessorKey: "name",
      header: ({ column }) => <SortHeader column={column}>שם</SortHeader>,
      cell: ({ row: { original: lead } }) => (
        <div className="whitespace-normal py-2 leading-snug">
          <span className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="rounded-sm text-start font-bold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(lead);
              }}
            >
              {lead.name}
            </button>
            {registered.has(lead.id) && <RegisteredBadge />}
          </span>
          <LeadAbout lead={lead} />
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "טלפון",
      cell: ({ row: { original: lead } }) => (
        <CallLink target={{ kind: "lead", leadId: lead.id }} phone={lead.phone} contactName={lead.name} />
      ),
      enableSorting: false,
    },
    {
      accessorKey: "status",
      header: ({ column }) => <SortHeader column={column}>סטטוס</SortHeader>,
      cell: ({ row: { original: lead } }) => <LeadStatus lead={lead} />,
    },
    {
      id: "assigned_trainer",
      header: "מאמן",
      cell: ({ row: { original: lead } }) => (
        <span className={lead.assigned_trainer?.full_name ? undefined : "text-muted-foreground"}>
          {lead.assigned_trainer?.full_name || "ללא שיוך"}
        </span>
      ),
      enableSorting: false,
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => <SortHeader column={column}>תאריך</SortHeader>,
      cell: ({ row: { original: lead } }) => (
        <span className="tabular-nums text-muted-foreground">
          {shortDateIn(israelDateStr(lead.created_at), today)}
        </span>
      ),
    },
    {
      accessorKey: "updated_at",
      header: ({ column }) => <SortHeader column={column}>עודכן</SortHeader>,
      cell: ({ row: { original: lead } }) => (
        <span className="text-muted-foreground">{updatedLabel(lead.updated_at, today)}</span>
      ),
    },
  ];
}

/** In words for the last week, then the short day, so an old row does not widen the column. */
function updatedLabel(updatedAt: string, today: string): string {
  const day = israelDateStr(updatedAt);
  return daysBetween(day, today) < 7 ? formatRelativeTime(updatedAt) : shortDateIn(day, today);
}

/** The club and birth year, and where it is easier for them to train. */
export function LeadAbout({ lead }: { lead: Lead }) {
  return (
    <span className="block text-[13px] text-muted-foreground">
      {leadAbout(lead)}
      {lead.preferred_location && <span className="block">נוח: {lead.preferred_location}</span>}
    </span>
  );
}

/** The status, and under it what the lead pays. */
export function LeadStatus({ lead }: { lead: Lead }) {
  const amount = leadAmount(lead);
  return (
    <span className="flex w-fit flex-col items-center gap-0.5">
      <LeadStatusBadge status={lead.status} />
      {amount !== null && (
        <span className="text-[13px] font-medium tabular-nums text-done-ink">₪{amount.toLocaleString("en-US")}</span>
      )}
    </span>
  );
}
