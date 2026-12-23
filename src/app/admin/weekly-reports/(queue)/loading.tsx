import { LIST_CARD_CLASS } from "@/components/admin/lists/list-styles";
import { Skeleton } from "@/components/ui/skeleton";

/** The queue on its way: the week, its bar, the filters, and the list beside the reader. */
export default function WeeklyReportsLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="טוען">
      <div className="flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-xl lg:h-10 lg:w-60 lg:flex-none" />
        <Skeleton className="h-11 w-11 rounded-xl lg:h-10 lg:w-36" />
      </div>
      <Skeleton className="h-[74px] rounded-2xl" />
      <div className="flex gap-2 overflow-hidden">
        {[96, 88, 92, 104, 150].map((width) => (
          <Skeleton key={width} className="h-11 shrink-0 rounded-full lg:h-9" style={{ width }} />
        ))}
      </div>
      <div className="items-start gap-5 lg:grid lg:grid-cols-[350px_minmax(0,1fr)]">
        <div className={LIST_CARD_CLASS}>
          {Array.from({ length: 8 }, (_, row) => (
            <div key={row} className="space-y-2 border-b border-forest/10 px-4 py-3 last:border-0">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
          ))}
        </div>
        <Skeleton className="hidden h-96 rounded-2xl lg:block" />
      </div>
    </div>
  );
}
