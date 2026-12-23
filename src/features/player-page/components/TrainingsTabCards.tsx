import { TrainingHistoryList } from "@/features/training-history/components/TrainingHistoryList";
import { trainingWeekDates, weekTally } from "@/lib/schedule/training-week";
import { loadPlayerTrainings, type PlayerTrainings } from "../lib/load-trainings";
import { PlayerCard } from "./PlayerCard";
import { ArboxFailedNote, noTrainingsText, WeekWorkoutsLink } from "./RecentTrainingsCard";
import { BookedTraining } from "./TrainingRows";

interface TrainingsTabCardsProps {
  traineeId: string;
  trainsOnline: boolean;
  /** Null when the trainee is not in Arbox. */
  arboxUserId: number | null;
}

/**
 * The trainings tab's main cards: the online week, the trainings booked, and
 * everything that already happened. On a phone the page's clip goes between
 * them, so each card carries its own place in the order.
 */
export async function TrainingsTabCards({ traineeId, trainsOnline, arboxUserId }: TrainingsTabCardsProps) {
  const trainings = await loadPlayerTrainings(traineeId, arboxUserId, trainsOnline);
  const { today, upcoming, past, branchNames, arbox, error } = trainings;
  const inSeveralBranches = new Set(upcoming.map((entry) => entry.branch_id)).size > 1;

  return (
    <>
      {trainsOnline && <OnlineWeekCard traineeId={traineeId} trainings={trainings} />}
      {upcoming.length > 0 && (
        <PlayerCard title="האימונים הבאים" className="order-1">
          <ul className="divide-y divide-forest/10">
            {upcoming.map((entry, i) => (
              <li key={entry.id} className={i === 0 ? "border-b-0" : undefined}>
                <BookedTraining
                  entry={entry}
                  today={today}
                  next={i === 0}
                  branch={inSeveralBranches && entry.branch_id ? branchNames[entry.branch_id] : undefined}
                />
              </li>
            ))}
          </ul>
        </PlayerCard>
      )}
      <PlayerCard title="מה היה" className="order-4">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {arbox === "failed" && <ArboxFailedNote />}
        {past.length > 0 ? (
          <TrainingHistoryList past={past} today={today} traineeId={traineeId} branchNames={branchNames} arbox={arbox} />
        ) : (
          !error &&
          arbox !== "failed" && (
            <p className="text-sm text-muted-foreground">
              {upcoming.length > 0 ? "עוד לא היה אימון" : noTrainingsText(arbox === "read", trainsOnline)}
            </p>
          )
        )}
      </PlayerCard>
    </>
  );
}

/** How much of this week's online workouts was done, and the way to build them. */
function OnlineWeekCard({ traineeId, trainings }: { traineeId: string; trainings: PlayerTrainings }) {
  const week = trainingWeekDates(trainings.today);
  const tally =
    trainings.sessions &&
    weekTally(
      trainings.sessions
        .filter((s) => s.slotId === null && s.date >= week[0] && s.date <= week[6])
        .map((s) => ({ session_date: s.date, completed_at: s.done ? s.date : null })),
    );
  return (
    <PlayerCard
      title="אימוני אונליין השבוע"
      className="order-1"
      end={<WeekWorkoutsLink traineeId={traineeId}>לבניית השבוע</WeekWorkoutsLink>}
    >
      {tally === null ? (
        <p className="text-sm text-muted-foreground">לא הצלחנו לקרוא את אימוני האונליין</p>
      ) : tally.built === 0 ? (
        <p className="text-sm text-muted-foreground">עוד לא נבנו אימונים לשבוע הזה</p>
      ) : (
        <p className="flex items-baseline gap-2">
          <span className="font-[family-name:var(--font-bebas)] text-[44px] leading-none tabular-nums">{tally.done}</span>
          <span className="text-sm text-muted-foreground">
            מתוך {tally.built} {tally.done === 1 ? "בוצע" : "בוצעו"} השבוע
          </span>
        </p>
      )}
    </PlayerCard>
  );
}
