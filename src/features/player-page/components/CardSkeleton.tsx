import { Skeleton } from "@/components/ui/skeleton";
import { PlayerCard } from "./PlayerCard";

/** Holds a card's place, under its own title, while its read is on the way. */
export function CardSkeleton({ title, rows = 3 }: { title: string; rows?: number }) {
  return (
    <PlayerCard title={title}>
      <div className="space-y-3" aria-busy="true">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </PlayerCard>
  );
}
