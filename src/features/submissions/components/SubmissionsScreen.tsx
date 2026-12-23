"use client";

import { cn } from "@/lib/utils";
import type { BranchOption } from "@/types/branches";
import type { Entry } from "../lib/entries";
import { SUBMISSION_TABS, TAB_LABELS, type SubmissionTab } from "../lib/kinds";
import type { PaginatedResult } from "../lib/types";
import { SubmissionsTab } from "./SubmissionsTab";
import { NOTHING_NARROWED, useSubmissionParams } from "./useSubmissionParams";

export interface SubmissionsScreenProps {
  /** The first page of each tab, with nothing narrowed but the branch. */
  firstPages: Record<SubmissionTab, PaginatedResult<Entry>>;
  /** Given to an admin only; a trainer sees their own branches. */
  branches: BranchOption[];
  branchId?: string;
  today: string;
}

/** Every form trainees and coaches sent, a tab a kind. */
export function SubmissionsScreen({ firstPages, ...rest }: SubmissionsScreenProps) {
  const [params, setParams] = useSubmissionParams();
  const { tab, form } = params;
  return (
    <div className="space-y-3 lg:space-y-5">
      <h1 className="sr-only">שאלונים</h1>
      <div className={cn("-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0", form && "max-lg:hidden")}>
        <div
          role="group"
          aria-label="סוג השאלון"
          className="flex w-max gap-1 rounded-xl border border-forest/10 bg-card p-1"
        >
          {SUBMISSION_TABS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === tab}
              onClick={() => void setParams({ tab: key, ...NOTHING_NARROWED })}
              className={cn(
                "flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
                key === tab ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {TAB_LABELS[key]}
              <span className="text-[13px] font-medium tabular-nums">{firstPages[key].total}</span>
            </button>
          ))}
        </div>
      </div>
      <SubmissionsTab
        key={`${tab} ${rest.branchId ?? ""}`}
        tab={tab}
        firstPage={firstPages[tab]}
        params={params}
        setParams={setParams}
        {...rest}
      />
    </div>
  );
}
