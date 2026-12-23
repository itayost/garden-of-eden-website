"use client";

import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";

import { FilterBar, Filters, type ListFilter } from "@/components/admin/lists/FilterBar";
import { FilterChips } from "@/components/admin/lists/FilterChips";
import { REPORT_SEGMENTS } from "../../lib/report-filters";
import type { ReportSegment } from "../../lib/report";
import { yearOptions } from "../../lib/results-view";
import type { BranchOption } from "@/types/branches";

const ALL = "all";

const SEGMENT_LABELS: Record<ReportSegment, string> = {
  answered: "ענו",
  seen: "ראו ולא ענו",
  unseen: "לא ראו",
};

/**
 * The page's own parameters. Every change also clears `page` in the same URL
 * update, so a changed view never lands on a page it may not have. shallow:
 * false makes nuqs re-render the server page, which builds the report.
 */
const PARAMS = {
  view: parseAsString,
  segment: parseAsStringLiteral(REPORT_SEGMENTS).withDefault("answered"),
  q: parseAsString.withDefault(""),
  branch: parseAsString.withDefault(ALL),
  year: parseAsInteger,
  page: parseAsInteger,
};

interface ResultsFiltersProps {
  /** The branches the viewer may filter by; the filter is left out for one or none. */
  branches: readonly BranchOption[];
  birthYears: readonly number[];
  /** The name search, on the Trainees' tab only. */
  search?: boolean;
}

/** Branch and birth year, and the name search on the Trainees' tab, all in the URL. */
export function ResultsFilters({ branches, birthYears, search = false }: ResultsFiltersProps) {
  const [params, setParams] = useQueryStates(PARAMS, { shallow: false });

  const filters: ListFilter[] = [];
  if (branches.length > 1) {
    filters.push({
      kind: "select",
      key: "branch",
      label: "סניף",
      value: params.branch,
      all: ALL,
      options: [{ value: ALL, label: "כל הסניפים" }, ...branches.map(({ id, nameHe }) => ({ value: id, label: nameHe }))],
      onChange: (branch) => void setParams({ branch: branch === ALL ? null : branch, page: null }),
    });
  }
  if (birthYears.length > 0) {
    filters.push({
      kind: "select",
      key: "year",
      label: "שנתון",
      value: params.year === null ? ALL : String(params.year),
      all: ALL,
      options: [
        { value: ALL, label: "כל השנתונים" },
        ...yearOptions(birthYears, params.year).map((year) => ({ value: String(year), label: String(year) })),
      ],
      onChange: (year) => void setParams({ year: year === ALL ? null : Number(year), page: null }),
    });
  }

  if (!search) return <Filters filters={filters} />;
  return (
    <FilterBar
      search={params.q}
      onSearchChange={(value) => void setParams({ q: value.trim() === "" ? null : value, page: null })}
      searchLabel="חיפוש חניך"
      filters={filters}
      className="max-lg:w-full"
    />
  );
}

/** Who answered, who only saw the Survey and who never did, with their counts. */
export function SegmentChips({ counts }: { counts: Record<ReportSegment, number> }) {
  const [params, setParams] = useQueryStates(PARAMS, { shallow: false });
  return (
    <FilterChips
      label="מצב התשובה"
      chips={REPORT_SEGMENTS.map((key) => ({ key, label: SEGMENT_LABELS[key], count: counts[key] }))}
      picked={params.segment}
      // The view goes along: an address that named only a segment keeps its tab.
      onPick={(segment) => void setParams({ segment, view: "people", page: null })}
    />
  );
}
