"use client";

import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import type { ListFilter } from "@/components/admin/lists/FilterBar";
import type { TrainerOption } from "@/lib/actions/admin-trainers-list";
import { LEAD_FILTER_ALL as ALL, type LeadFilters } from "@/lib/leads/lead-list";
import { TEAMS } from "@/lib/whatsapp/flow-constants";
import { LEAD_STATUSES, LEAD_UNASSIGNED_VALUE, type LeadStatus } from "@/types/leads";

const PARAMS = {
  q: parseAsString.withDefault(""),
  status: parseAsString.withDefault(ALL),
  haifa: parseAsBoolean.withDefault(false),
  team: parseAsString.withDefault(ALL),
  flow: parseAsString.withDefault(ALL),
  at: parseAsString.withDefault(ALL),
};

export type LeadStatusFilter = LeadStatus | typeof ALL;

const asStatus = (value: string): LeadStatusFilter => LEAD_STATUSES.find((status) => status === value) ?? ALL;

/** The list's filters, kept in the address; `onChange` runs with every change. */
export function useLeadFilters(trainers: readonly TrainerOption[], onChange: () => void) {
  const [params, setParams] = useQueryStates(PARAMS);
  const set = (change: Partial<{ [K in keyof typeof params]: (typeof params)[K] }>) => {
    onChange();
    void setParams(change);
  };

  const filters: LeadFilters = {
    search: params.q,
    haifa: params.haifa,
    team: params.team,
    flow: params.flow,
    trainer: params.at,
  };

  const fields: ListFilter[] = [
    {
      kind: "select",
      key: "at",
      label: "מאמן משוייך",
      value: params.at,
      all: ALL,
      options: [
        { value: ALL, label: "כל המאמנים" },
        { value: LEAD_UNASSIGNED_VALUE, label: "ללא שיוך" },
        ...trainers.map((trainer) => ({ value: trainer.id, label: trainer.full_name || "מאמן ללא שם" })),
      ],
      onChange: (at) => set({ at }),
    },
    {
      kind: "select",
      key: "team",
      label: "קבוצה",
      value: params.team,
      all: ALL,
      options: [
        { value: ALL, label: "כל הקבוצות" },
        ...TEAMS.map((team) => ({ value: team.id, label: team.title })),
      ],
      onChange: (team) => set({ team }),
    },
    {
      kind: "select",
      key: "flow",
      label: "סטטוס שיחה",
      value: params.flow,
      all: ALL,
      options: [
        { value: ALL, label: "סטטוס שיחה: הכל" },
        { value: "complete", label: "סטטוס שיחה: הושלם" },
        { value: "pending", label: "סטטוס שיחה: ממתין" },
      ],
      onChange: (flow) => set({ flow }),
    },
    {
      kind: "toggle",
      key: "haifa",
      label: "מחיפה בלבד",
      value: params.haifa,
      onChange: (haifa) => set({ haifa }),
    },
  ];

  return {
    filters,
    fields,
    status: asStatus(params.status),
    setSearch: (q: string) => set({ q }),
    setStatus: (status: LeadStatusFilter) => set({ status }),
  };
}
