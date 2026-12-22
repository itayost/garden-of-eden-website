import Link from "next/link";
import { getTrainingHistoryAction } from "@/features/training-history/lib/actions/training-history";
import { historySummary } from "@/lib/schedule/training-history";
import { hebrewWeekday } from "@/lib/utils/date";
import { shortDate } from "@/lib/utils/iso-date";
import { HISTORY_STATUS_LABELS, HISTORY_STATUS_TONES, recentTrainings, trainingsLine } from "../lib/trainings";
import { CARD_LINK_CLASS, DayNumber, PlayerCard, StateChip } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";

const ROWS = 5;

/** The overview's trainings: the nearest bookings and the latest sessions, with the way to the full list. */
export async function RecentTrainingsCard({ traineeId, trainsOnline }: { traineeId: string; trainsOnline: boolean }) {
  const result = await getTrainingHistoryAction(traineeId);
  const entries = result.success ? result.data.entries : [];
  const line = trainingsLine(historySummary(entries));

  return (
    <PlayerCard
      title="אימונים אחרונים"
      subtitle={line || undefined}
      end={
        <div className="flex shrink-0 items-center gap-4">
          {trainsOnline && <WeekWorkoutsLink traineeId={traineeId} />}
          {entries.length > 0 && <OpenTabLink tab="trainings">כל האימונים</OpenTabLink>}
        </div>
      }
    >
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין אימונים ביומן</p>
      ) : (
        <ul className="-my-1 divide-y divide-forest/10">
          {recentTrainings(entries, ROWS).map((entry) => {
            const details = [entry.trainer_names.join(", "), entry.location_he].filter(Boolean).join(" · ");
            return (
              <li key={entry.id} className="flex items-center gap-3.5 py-2.5">
                <DayNumber className="w-[52px]">{shortDate(entry.schedule_date)}</DayNumber>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold">
                    {hebrewWeekday(entry.schedule_date)} <span dir="ltr">{entry.start_time.slice(0, 5)}</span>
                  </p>
                  {details && <p className="truncate text-[13px] text-muted-foreground">{details}</p>}
                </div>
                <StateChip tone={HISTORY_STATUS_TONES[entry.status]}>{HISTORY_STATUS_LABELS[entry.status]}</StateChip>
              </li>
            );
          })}
        </ul>
      )}
    </PlayerCard>
  );
}

/** An online or hybrid trainee has no calendar Slot to open the builder from, so the page links to their week. */
export function WeekWorkoutsLink({ traineeId }: { traineeId: string }) {
  return (
    <Link href={`/admin/schedule/session/${traineeId}`} className={CARD_LINK_CLASS}>
      אימוני השבוע
    </Link>
  );
}
