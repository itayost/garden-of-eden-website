import { weekSummary, type TabCounts } from "../../lib/queue-view";
import { STATUS_COLOR, type BarPart } from "./status-colors";

const PARTS: readonly BarPart[] = ["held", "pending", "approved", "sent"];

/**
 * Where the week stands: one sentence, and a bar split by status. The filter
 * chips under it carry the same colours and each status's count.
 */
export function WeekStatus({ counts, sendTiming }: { counts: TabCounts; sendTiming: string }) {
  const { total, todo } = weekSummary(counts);
  const all = PARTS.reduce((sum, part) => sum + counts[part], 0);
  return (
    <section aria-label="מצב השבוע" className="space-y-2.5 rounded-2xl border border-forest/10 bg-card px-4 py-3.5">
      {total === null ? (
        <p className="text-[15px] text-muted-foreground">אין דוחות בשבוע הזה</p>
      ) : (
        <>
          <p className="text-[15px]">
            <strong>{total}.</strong> {todo ? `${todo}. ${sendTiming}.` : "אין דוחות לטיפול."}
          </p>
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            {PARTS.filter((part) => counts[part] > 0).map((part) => (
              <span key={part} className={STATUS_COLOR[part]} style={{ width: `${(counts[part] / all) * 100}%` }} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
