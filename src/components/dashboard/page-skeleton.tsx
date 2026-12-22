import { cn } from "@/lib/utils";

/**
 * The trainee area's loading placeholder, drawn in the page's own shapes: the
 * place tabs, the page title, then white cards on the paper ground. Each
 * `loading.tsx` names only what its page has, so the switch from placeholder
 * to page does not jump.
 */
function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-chip", className)} />;
}

export function PageSkeleton({
  tabs = 0,
  header = true,
  back = false,
  cards = [],
  grid,
}: {
  /** How many place tabs the page shows on top (0 for none). */
  tabs?: number;
  /** A page title and its one line. */
  header?: boolean;
  /** A small back link above everything (forms, lessons, drills). */
  back?: boolean;
  /** Heights in px of the full-width cards, top to bottom. */
  cards?: number[];
  /** A two-column grid of small cards after the full-width ones. */
  grid?: { count: number; height: number };
}) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="טוען">
      {back && <Bone className="h-4 w-28" />}
      {tabs > 0 && (
        <div className="flex gap-1 rounded-xl border border-forest/10 bg-card p-1">
          {Array.from({ length: tabs }).map((_, i) => (
            <Bone key={i} className="h-10 flex-1 rounded-lg" />
          ))}
        </div>
      )}
      {header && (
        <div className="flex flex-col gap-2 pb-1">
          <Bone className="h-8 w-44" />
          <Bone className="h-4 w-64" />
        </div>
      )}
      {cards.map((height, i) => (
        <div key={i} className="rounded-2xl border border-forest/10 bg-card p-4" style={{ height }}>
          <div className="flex items-center gap-3">
            <Bone className="size-10 rounded-xl" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-4 w-32" />
              <Bone className="h-3 w-48" />
            </div>
          </div>
        </div>
      ))}
      {grid && (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: grid.count }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-forest/10 bg-card p-4" style={{ height: grid.height }}>
              <Bone className="size-10 rounded-xl" />
              <Bone className="mt-3 h-4 w-20" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
