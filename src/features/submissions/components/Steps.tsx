import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Previous and next: beside the name on a computer (`compact`), a bar at the bottom of a phone. */
export function Steps({
  place,
  total,
  onStep,
  previous,
  next,
  compact,
}: {
  place: number;
  total: number;
  onStep: (by: 1 | -1) => void;
  previous: boolean;
  next: boolean;
  compact?: boolean;
}) {
  const where = (
    <span className="whitespace-nowrap text-[13.5px] tabular-nums text-muted-foreground">
      {place} מתוך {total}
    </span>
  );
  if (compact) {
    return (
      <div className="hidden shrink-0 items-center gap-2 lg:flex">
        {where}
        <Button variant="outline" size="icon-lg" className="rounded-xl" disabled={!previous} onClick={() => onStep(-1)} aria-label="הקודם">
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button variant="outline" size="icon-lg" className="rounded-xl" disabled={!next} onClick={() => onStep(1)} aria-label="הבא">
          <ChevronLeft aria-hidden="true" />
        </Button>
      </div>
    );
  }
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-forest/10 bg-card p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] lg:hidden">
      <Button variant="outline" size="tap" className="flex-1 font-bold" disabled={!previous} onClick={() => onStep(-1)}>
        <ChevronRight aria-hidden="true" />
        הקודם
      </Button>
      {where}
      <Button variant="outline" size="tap" className="flex-1 font-bold" disabled={!next} onClick={() => onStep(1)}>
        הבא
        <ChevronLeft aria-hidden="true" />
      </Button>
    </div>
  );
}
