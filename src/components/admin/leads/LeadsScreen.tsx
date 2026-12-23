"use client";

import { useCallback, useMemo, useState } from "react";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { parseAsString, useQueryState } from "nuqs";
import { ArrowRight } from "lucide-react";
import { FilterBar } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { usePhonePanel } from "@/hooks/usePhonePanel";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { countByStatus, filterLeads, LEAD_FILTER_ALL, leadTabStats } from "@/lib/leads/lead-list";
import { cn } from "@/lib/utils";
import type { LeadTab } from "@/types/lead-tabs";
import { LEAD_STATUS_LABELS, LEAD_STATUSES, type Lead } from "@/types/leads";
import { LeadCreateDialog } from "./LeadCreateDialog";
import { LeadList, leadRowId, useLeadTable } from "./LeadList";
import { LeadsPhoneMenu, LeadsTopBar } from "./LeadsActions";
import { LeadStatsLine } from "./LeadStatsLine";
import { LeadsTabs } from "./LeadsTabs";
import { LeadTabsManager } from "./LeadTabsManager";
import { PasteLeadsDialog } from "./PasteLeadsDialog";
import { LeadRecord } from "./record/LeadRecord";
import { useLeadFilters } from "./useLeadFilters";

const NEWEST_FIRST: SortingState = [{ id: "created_at", desc: true }];
const FIRST_PAGE: PaginationState = { pageIndex: 0, pageSize: 10 };

interface LeadsScreenProps {
  leads: Lead[];
  /** The leads that have a trainee on the site. */
  registeredLeadIds: string[];
  tabs: LeadTab[];
  activeTab: LeadTab;
  /** How many leads each tab holds, by its slug. */
  counts: Record<string, number>;
  trainers: TrainerOption[];
  canManageTabs: boolean;
  /** The Israel day. */
  today: string;
}

/** One tab's leads, and the open one beside the list (instead of it on a phone). */
export function LeadsScreen({
  leads,
  registeredLeadIds,
  tabs,
  activeTab,
  counts,
  trainers,
  canManageTabs,
  today,
}: LeadsScreenProps) {
  const [sorting, setSorting] = useState(NEWEST_FIRST);
  const [pagination, setPagination] = useState(FIRST_PAGE);
  const [dialog, setDialog] = useState<"create" | "paste" | "tabs" | null>(null);
  const [asked, setAsked] = useQueryState("lead", parseAsString);
  const { filters, fields, status, setSearch, setStatus } = useLeadFilters(trainers, () =>
    setPagination((page) => ({ ...page, pageIndex: 0 })),
  );

  const registered = useMemo(() => new Set(registeredLeadIds), [registeredLeadIds]);
  const matching = filterLeads(leads, filters);
  const byStatus = countByStatus(matching);
  const listed = useMemo(
    () => (status === LEAD_FILTER_ALL ? matching : matching.filter((lead) => lead.status === status)),
    // `matching` is a new array each time; its inputs are what it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [leads, status, ...Object.values(filters)],
  );

  const open = useCallback(
    (lead: Lead) => void setAsked(lead.id, { history: "push" }),
    [setAsked],
  );
  const table = useLeadTable({
    leads: listed,
    registered,
    today,
    onOpen: open,
    sorting,
    onSortingChange: setSorting,
    pagination,
    onPaginationChange: setPagination,
  });

  // A lead that was asked for stays open when a filter leaves it out, as after
  // a status change; with none asked for, a computer shows the first in the list.
  const askedLead = leads.find((lead) => lead.id === asked) ?? null;
  const shown = askedLead ?? table.getRowModel().rows[0]?.original ?? null;
  const panel = usePhonePanel(askedLead?.id ?? null, leadRowId);
  const onPhoneList = cn(askedLead && "max-lg:hidden");
  const dialogProps = (name: typeof dialog) => ({
    open: dialog === name,
    onOpenChange: (next: boolean) => setDialog(next ? name : null),
  });

  return (
    <div className="space-y-3 lg:space-y-5">
      <LeadsTopBar leads={leads} onPaste={() => setDialog("paste")} onCreate={() => setDialog("create")} />

      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", onPhoneList)}>
        <LeadsTabs
          tabs={tabs}
          activeSlug={activeTab.slug}
          counts={counts}
          onManage={canManageTabs ? () => setDialog("tabs") : undefined}
        />
        <div className="ms-auto max-lg:hidden">
          <LeadStatsLine stats={leadTabStats(leads, today)} />
        </div>
      </div>

      <div className={onPhoneList}>
        <FilterBar
          search={filters.search}
          onSearchChange={setSearch}
          searchLabel="שם או טלפון"
          filters={fields}
          resultLabel={`${listed.length} לידים`}
          clearable
          after={
            <LeadsPhoneMenu
              leads={leads}
              onPaste={() => setDialog("paste")}
              onManageTabs={canManageTabs ? () => setDialog("tabs") : undefined}
            />
          }
          className="max-lg:flex-nowrap"
        />
      </div>

      <div className="items-start gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className={cn("space-y-3 lg:space-y-0", LIST_CARD_ON_COMPUTER, onPhoneList)}>
          <div className="lg:p-3.5 lg:pb-1.5">
            <FilterChips
              label="סטטוס הליד"
              chips={[
                { key: LEAD_FILTER_ALL, label: "הכל", count: matching.length },
                ...LEAD_STATUSES.map((key) => ({ key, label: LEAD_STATUS_LABELS[key], count: byStatus[key] })),
              ]}
              picked={status}
              onPick={setStatus}
            />
          </div>
          <div className="lg:hidden">
            <LeadStatsLine stats={leadTabStats(leads, today)} />
          </div>
          <div className={cn(LIST_CARD_CLASS, "lg:rounded-none lg:border-0")}>
            <LeadList table={table} shownId={shown?.id ?? null} registered={registered} today={today} onOpen={open} />
          </div>
        </div>

        {shown && (
          <div ref={panel} className={cn("min-w-0 scroll-mt-20", !askedLead && "max-lg:hidden")}>
            <button
              type="button"
              onClick={() => void setAsked(null)}
              className="mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground lg:hidden"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              חזרה לרשימה
            </button>
            <LeadRecord
              key={shown.id}
              lead={shown}
              trainers={trainers}
              tabs={tabs}
              today={today}
              onChanged={() => void setAsked(shown.id)}
              onDeleted={() => void setAsked(null)}
            />
          </div>
        )}
      </div>

      <LeadCreateDialog {...dialogProps("create")} defaultTabId={activeTab.id} tabs={tabs} trainers={trainers} />
      <PasteLeadsDialog key={activeTab.id} {...dialogProps("paste")} tabs={tabs} activeTabId={activeTab.id} />
      {canManageTabs && <LeadTabsManager {...dialogProps("tabs")} tabs={tabs} />}
    </div>
  );
}

/** On a computer the status pills sit inside the list's card; on a phone they stand above it. */
const LIST_CARD_ON_COMPUTER =
  "lg:overflow-hidden lg:rounded-2xl lg:border lg:border-forest/10 lg:bg-card";
