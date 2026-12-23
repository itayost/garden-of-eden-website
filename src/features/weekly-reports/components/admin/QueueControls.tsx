"use client";

import { useQueryState } from "nuqs";
import { branchFilters } from "@/components/admin/assessments/list-filters";
import { Filters } from "@/components/admin/lists/FilterBar";
import { BRANCH_FILTER_ALL } from "@/lib/admin/branch-filter";
import type { BranchOption } from "@/types/branches";
import { WeekPicker } from "./WeekPicker";

interface QueueControlsProps {
  /** Report weeks (their Fridays), newest first. */
  weeks: readonly string[];
  week: string;
  current: string;
  branches: BranchOption[];
  branch: string | undefined;
}

/** The week and the branch in view, both in the URL; on a phone the branch waits behind the filter button. */
export function QueueControls({ weeks, week, current, branches, branch }: QueueControlsProps) {
  const [, setBranch] = useQueryState("branch", { shallow: false });
  return (
    <>
      <WeekPicker weeks={weeks} value={week} current={current} />
      <Filters
        filters={branchFilters(branches, branch ?? BRANCH_FILTER_ALL, (value) => {
          void setBranch(value === BRANCH_FILTER_ALL ? null : value);
        })}
      />
    </>
  );
}
