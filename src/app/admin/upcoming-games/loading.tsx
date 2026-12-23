import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Skeleton } from "@/components/ui/skeleton";

/** The games on their way: the branch pills, then two days with their rows. */
export default function UpcomingGamesLoading() {
  return (
    <div className="max-w-4xl space-y-6" aria-busy="true" aria-label="טוען">
      <div className="flex gap-2 overflow-hidden">
        {[112, 104, 80].map((width) => (
          <Skeleton key={width} className="h-11 shrink-0 rounded-full lg:h-9" style={{ width }} />
        ))}
      </div>
      {[2, 4].map((rows) => (
        <div key={rows} className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <div className={LIST_CARD_CLASS}>
            {Array.from({ length: rows }, (_, row) => (
              <div key={row} className="border-b border-forest/10 px-4 py-5 last:border-0">
                <Skeleton className="h-5 w-56" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
