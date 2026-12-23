import { Skeleton } from "@/components/ui/skeleton";

/** A trainee's record page on its way: the name, a wide card and the side cards. */
export function RecordSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="טוען">
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-16 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-36" />
        </div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-6">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}
