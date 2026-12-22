import { Skeleton } from "@/components/ui/skeleton";

/** The trainee page's own shape: who, the tab row, and the overview's two columns. */
export default function UserDetailLoading() {
  return (
    <div className="space-y-4 lg:space-y-5" aria-busy="true">
      <Skeleton className="h-5 w-24" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-[60px] rounded-full lg:size-[76px]" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-60" />
        </div>
      </div>
      <Skeleton className="h-[52px] w-full max-w-[620px] rounded-xl" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
        <div className="space-y-4 lg:space-y-5">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
        <div className="space-y-4 lg:space-y-5">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
