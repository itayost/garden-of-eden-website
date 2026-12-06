import { Skeleton } from "@/components/ui/skeleton";

/** The staff home's shape while it loads: header, shift card, two sections of tasks. */
export default function AdminLoading() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6" aria-busy="true">
      <span className="sr-only" role="status">
        טוען את המשימות שלך
      </span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>

      <Skeleton className="h-[104px] w-full rounded-xl" />

      {[3, 2].map((rows, section) => (
        <div key={section} className="flex flex-col gap-2.5">
          <Skeleton className="h-5 w-28" />
          <div className="flex flex-col gap-px overflow-hidden rounded-xl border bg-border">
            {Array.from({ length: rows }).map((_, i) => (
              <div key={i} className="flex items-start gap-3 bg-card px-4 py-4">
                <Skeleton className="size-9 flex-none rounded-lg sm:size-10" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="hidden h-10 w-24 flex-none rounded-md sm:block" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
