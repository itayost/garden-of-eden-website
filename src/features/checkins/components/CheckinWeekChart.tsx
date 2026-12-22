import { StateChip } from "@/features/player-page/components/PlayerCard";
import { hebrewWeekday } from "@/lib/utils/date";
import { shortDate } from "@/lib/utils/iso-date";
import { formatSleepHours, SLEEP_MAX } from "../lib/checkin";
import type { CheckinWeek } from "../lib/week";

const BAR_HEIGHT = 80;
/** By weekday, Sunday first. */
const DAY_LETTERS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

const letterOf = (date: string) => DAY_LETTERS[new Date(`${date}T00:00:00Z`).getUTCDay()];

/** The last seven days of Check-ins: averages, a bar of sleep a day and the energy under it. */
export function CheckinWeekChart({ week }: { week: CheckinWeek }) {
  if (week.sleep === null || week.energy === null) {
    return <p className="text-sm text-muted-foreground">לא מולא צ׳ק-אין ב-7 הימים האחרונים</p>;
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        <Average value={week.sleep} label="שעות שינה בממוצע" />
        <Average value={week.energy} label="אנרגיה בממוצע, מתוך 5" />
      </div>
      <div className="flex gap-2 text-xs">
        <div aria-hidden="true" className="flex shrink-0 flex-col justify-end gap-1 text-muted-foreground">
          <span>שינה</span>
          <span>יום</span>
          <span>אנרגיה</span>
        </div>
        <ul className="flex min-w-0 flex-1 gap-1">
          {week.days.map(({ date, checkin }) => (
            <li key={date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="sr-only">
                {hebrewWeekday(date)} {shortDate(date)}:{" "}
                {checkin ? `שינה ${formatSleepHours(checkin.sleepHours)} שעות, אנרגיה ${checkin.energy} מתוך 5` : "לא מולא"}
              </span>
              <span aria-hidden="true" className="flex w-full flex-1 flex-col items-center justify-end gap-0.5" style={{ minHeight: BAR_HEIGHT }}>
                {checkin ? (
                  <>
                    <span className="font-semibold">{formatSleepHours(checkin.sleepHours)}</span>
                    <span
                      className="w-full max-w-6 rounded-[5px] bg-done-ink"
                      style={{ height: Math.round((checkin.sleepHours / SLEEP_MAX) * BAR_HEIGHT * 0.8) }}
                    />
                  </>
                ) : (
                  <span className="w-full max-w-6 border-t-2 border-dashed border-forest/40" />
                )}
              </span>
              <span aria-hidden="true" className="text-muted-foreground">{letterOf(date)}</span>
              <span aria-hidden="true" className="font-semibold">{checkin?.energy ?? "-"}</span>
            </li>
          ))}
        </ul>
      </div>
      {week.soreOn.length > 0 && (
        <p className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          <StateChip tone="attention">עייפות שרירים</StateChip>
          ב-{week.soreOn.map(shortDate).join(", ")}
        </p>
      )}
    </div>
  );
}

function Average({ value, label }: { value: number; label: string }) {
  return (
    <p className="flex items-baseline gap-1.5">
      <span className="font-[family-name:var(--font-bebas)] text-[28px] leading-none">{formatSleepHours(value)}</span>
      <span className="text-[13px] text-muted-foreground">{label}</span>
    </p>
  );
}
