import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import type { PersonRow } from "../../lib/report";
import { israelDayMonth } from "../../lib/results-view";
import { PersonBlock } from "./PersonBlock";

interface PeopleListProps {
  rows: readonly PersonRow[];
  /** "ראו ולא ענו" says when each first saw the Survey; "לא ראו" has no date to give. */
  showSeenDate: boolean;
}

/**
 * The Trainees of the two lists without answers, so staff can remind them in
 * person. A row is a link to the Trainee's staff page.
 */
export function PeopleList({ rows, showSeenDate }: PeopleListProps) {
  return (
    <ul className="divide-y divide-forest/10 border-t border-forest/10">
      {rows.map((row) => (
        <li key={row.profileId}>
          <Link
            href={`/admin/users/${row.profileId}`}
            className="flex min-h-[58px] items-center gap-3 px-4 py-2.5 outline-none hover:bg-chip/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="min-w-0 flex-1">
              <PersonBlock fullName={row.fullName} branchNames={row.branchNames} birthYear={row.birthYear} />
            </span>
            {showSeenDate && row.firstSeenAt !== null && (
              <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
                ראה ב-{israelDayMonth(row.firstSeenAt)}
              </span>
            )}
            <ChevronLeft aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
