import { cn } from "@/lib/utils";
import { MAX_CELLS, sessionCells, sessionLegend, type SessionCell } from "../lib/card-sessions";

const CELL: Record<SessionCell, string> = {
  used: "bg-forest",
  booked:
    "border-2 border-forest bg-[repeating-linear-gradient(135deg,var(--color-forest)_0_3px,transparent_3px_7px)]",
  left: "border-2 border-forest/50 bg-card",
};

/** A Card's sessions drawn one by one; a large Card as a bar in proportion. */
export function SessionsBar({
  headline,
  ...counts
}: {
  used: number;
  booked: number;
  sessionsLeft: number | null;
  /** The number the card leads with. */
  headline: number | null;
}) {
  const cells = sessionCells(counts);
  if (!cells || cells.length === 0) return null;
  const legend = sessionLegend(counts, headline);
  const segments: { kind: SessionCell; size: number }[] =
    cells.length <= MAX_CELLS
      ? cells.map((kind) => ({ kind, size: 1 }))
      : (["used", "booked", "left"] as const)
          .map((kind) => ({ kind, size: cells.filter((c) => c === kind).length }))
          .filter((segment) => segment.size > 0);
  return (
    <div className="space-y-2.5">
      <div aria-hidden="true" className={cn("flex", cells.length > 12 ? "gap-0.5 lg:gap-1" : "gap-[5px]")}>
        {segments.map(({ kind, size }, i) => (
          <span key={i} style={{ flexGrow: size }} className={cn("h-6 min-w-0 basis-0 rounded-[6px] lg:h-7", CELL[kind])} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
        {legend.map(({ kind, text }) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-3 rounded-[3px]", CELL[kind])} />
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
