import { Skeleton } from "@/components/ui/skeleton";
import { LIST_CARD_CLASS } from "./list-styles";

/** A staff list on its way: the filter line and the card with its rows. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="טוען">
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-60 rounded-xl" />
        <Skeleton className="h-11 w-40 rounded-xl" />
      </div>
      <div className={LIST_CARD_CLASS}>
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex items-center justify-between gap-4 border-b border-forest/10 px-4 py-4 last:border-0">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
