import type { ListFilter } from "@/components/admin/lists/FilterBar";
import { BRANCH_FILTER_ALL, BRANCH_FILTER_NONE, buildBranchFilterOptions } from "@/lib/admin/branch-filter";
import { AGE_GROUPS } from "@/types/assessment";
import type { BranchOption } from "@/types/branches";

export function ageFilter(value: string, onChange: (value: string) => void): ListFilter {
  return {
    kind: "select",
    key: "age",
    label: "קבוצת גיל",
    value,
    all: "all",
    options: [
      { value: "all", label: "כל קבוצות הגיל" },
      ...AGE_GROUPS.map((group) => ({ value: group.id, label: group.labelHe })),
    ],
    onChange,
  };
}

/** The branch filter, only for a viewer who was given branches to pick from. */
export function branchFilters(
  branches: readonly BranchOption[],
  value: string,
  onChange: (value: string) => void,
): ListFilter[] {
  if (branches.length === 0) return [];
  return [
    {
      kind: "select",
      key: "branch",
      label: "סניף",
      value,
      all: BRANCH_FILTER_ALL,
      options: buildBranchFilterOptions(branches).filter((option) => option.value !== BRANCH_FILTER_NONE),
      onChange,
    },
  ];
}
