import Link from "next/link";
import { ChipCount, FILTER_CHIP_ROW_CLASS, filterChipClass } from "@/components/admin/lists/FilterChips";
import { cn } from "@/lib/utils";
import { filterCount, QUEUE_FILTERS, queueHref, type QueueFilter, type QueueLocation, type TabCounts } from "../../lib/queue-view";
import { FILTER_COLOR } from "./status-colors";

interface QueueFiltersProps {
  active: QueueFilter;
  counts: TabCounts;
  /** The week and branch in view; a filter keeps them and closes the open report. */
  location: Omit<QueueLocation, "tab" | "report">;
}

/** The list's filters with their counts; the coloured squares read the week's bar. */
export function QueueFilters({ active, counts, location }: QueueFiltersProps) {
  return (
    <nav aria-label="סינון הדוחות" className={FILTER_CHIP_ROW_CLASS}>
      {QUEUE_FILTERS.map(({ filter, label }) => (
        <Link
          key={filter}
          href={queueHref({ ...location, tab: filter })}
          scroll={false}
          aria-current={filter === active ? "page" : undefined}
          className={filterChipClass(filter === active)}
        >
          {FILTER_COLOR[filter] && (
            <span className={cn("size-2.5 rounded-[3px]", FILTER_COLOR[filter])} aria-hidden="true" />
          )}
          {label}
          <ChipCount>{filterCount(filter, counts)}</ChipCount>
        </Link>
      ))}
    </nav>
  );
}
