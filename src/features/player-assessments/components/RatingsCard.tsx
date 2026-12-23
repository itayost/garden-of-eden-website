import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import type { CalculatedRatings } from "@/lib/assessment-to-rating";

const RATINGS = [
  ["pace", "מהירות"],
  ["shooting", "בעיטה"],
  ["passing", "מסירות"],
  ["dribbling", "כדרור"],
  ["defending", "הגנה"],
  ["physical", "פיזי"],
] as const;

/** The ratings the last assessment gives, as bars. */
export function RatingsCard({ ratings }: { ratings: CalculatedRatings }) {
  return (
    <PlayerCard
      title="דירוג שחקן"
      subtitle="מחושב מהמבדק האחרון"
      end={
        <span className="font-[family-name:var(--font-bebas)] text-[38px] leading-none tabular-nums">
          {ratings.overall_rating ?? "-"}
        </span>
      }
    >
      <dl className="space-y-2.5">
        {RATINGS.map(([key, label]) => {
          const value = ratings[key];
          return (
            <div key={key} className="flex items-center gap-3 text-sm">
              <dt className="w-14 shrink-0 text-muted-foreground">{label}</dt>
              <dd className="flex flex-1 items-center gap-3">
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-chip" aria-hidden="true">
                  <span className="block h-full rounded-full bg-done-ink" style={{ width: `${Math.min(100, value ?? 0)}%` }} />
                </span>
                <span className="w-6 text-end font-bold tabular-nums">{value ?? "-"}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </PlayerCard>
  );
}
