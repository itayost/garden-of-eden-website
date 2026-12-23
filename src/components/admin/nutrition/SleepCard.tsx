import type { SleepDataPoint } from "@/features/nutrition/types";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";

const MONTHS_SHOWN = 6;

const RANGES = [
  { key: "good", label: "8 עד 11 שעות", color: "bg-done-ink" },
  { key: "moderate", label: "6 עד 8", color: "bg-[#A9BD93]" },
  { key: "poor", label: "4 עד 6", color: "bg-[#C98A04]" },
] as const;

/** "דצמ׳": the month under its bar. */
const shortMonth = (month: string) =>
  new Intl.DateTimeFormat("he-IL", { month: "short", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** How the trainee slept by month, from the pre-workout form: a small card at the page's side. */
export function SleepCard({ data }: { data: SleepDataPoint[] }) {
  const months = data.slice(-MONTHS_SHOWN);
  const total = months.reduce((sum, month) => sum + month.total, 0);
  if (total === 0) {
    return (
      <PlayerCard title="שינה">
        <p className="text-sm text-muted-foreground">אין עדיין נתוני שינה. הם מגיעים מהשאלון לפני אימון.</p>
      </PlayerCard>
    );
  }
  const slept = months.reduce((sum, month) => sum + month.good + month.moderate, 0);
  const tallest = Math.max(...months.map((month) => month.total));

  return (
    <PlayerCard
      title="שינה"
      end={
        <span className="font-[family-name:var(--font-bebas)] text-[32px] leading-none tabular-nums">
          {Math.round((slept / total) * 100)}%
        </span>
      }
      subtitle="לילות של 6 שעות ומעלה, לפי השאלון לפני אימון"
    >
      <ul className="flex items-end justify-between gap-2">
        {months.map((month) => (
          <li key={month.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="flex h-[120px] w-full max-w-8 flex-col justify-end gap-0.5" aria-hidden="true">
              {RANGES.filter(({ key }) => month[key] > 0).map(({ key, color }) => (
                <span
                  key={key}
                  className={cn("w-full first:rounded-t-md", color)}
                  style={{ height: `${(month[key] / tallest) * 100}%` }}
                />
              ))}
            </span>
            <span className="text-[12.5px] text-muted-foreground" aria-hidden="true">
              {shortMonth(month.month)}
            </span>
            <span className="sr-only">
              {month.monthDisplay}: {RANGES.map(({ key, label }) => `${label}: ${month[key]}`).join(", ")}
            </span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-wrap gap-x-3.5 gap-y-1" aria-hidden="true">
        {RANGES.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span className={cn("size-3 rounded-[3px]", color)} />
            {label}
          </li>
        ))}
      </ul>
    </PlayerCard>
  );
}
