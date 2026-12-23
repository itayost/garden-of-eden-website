import Link from "next/link";

import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { cn } from "@/lib/utils";
import { SURVEY_LIST_FILTERS, type SurveyListFilter } from "../../lib/state";

const FILTER_LABELS: Record<SurveyListFilter, string> = {
  all: "הכל",
  open: "פתוחים",
  draft: "טיוטות",
  ended: "הסתיימו",
};

const filterHref = (filter: SurveyListFilter) => (filter === "all" ? "/admin/surveys" : `/admin/surveys?state=${filter}`);

/** The list's states with their counts, kept in `?state=`. */
export function SurveyListFilters({ picked, counts }: { picked: SurveyListFilter; counts: Record<SurveyListFilter, number> }) {
  return (
    <nav aria-label="סינון לפי מצב" className={cn(FILTER_CHIP_ROW_CLASS, "mx-0 px-4 py-3.5 lg:px-4")}>
      {SURVEY_LIST_FILTERS.map((filter) => (
        <Link
          key={filter}
          href={filterHref(filter)}
          aria-current={filter === picked ? "page" : undefined}
          className={filterChipClass(filter === picked)}
        >
          {FILTER_LABELS[filter]}
          <ChipCount>{counts[filter]}</ChipCount>
        </Link>
      ))}
    </nav>
  );
}
