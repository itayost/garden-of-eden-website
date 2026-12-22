import Link from "next/link";
import { gameDayLabel } from "@/features/next-game/lib/format";
import { getTrainingHistoryAction } from "@/features/training-history/lib/actions/training-history";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { loadRecentEntrances } from "@/lib/attendance/recent-entrances";
import { historySummary, type HistoryEntry } from "@/lib/schedule/training-history";
import { hebrewWeekday } from "@/lib/utils/date";
import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import {
  HISTORY_STATUS_LABELS,
  HISTORY_STATUS_TONES,
  trainingsLine,
  trainingsOverview,
  type PastTraining,
} from "../lib/trainings";
import { CARD_LINK_CLASS, DayNumber, PlayerCard, StateChip } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";

const PAST_ROWS = 4;

interface RecentTrainingsCardProps {
  traineeId: string;
  trainsOnline: boolean;
  /** Null when the trainee is not in Arbox. */
  arboxUserId: number | null;
}

/** The overview's trainings: the next one, and the latest from the calendar and from Arbox. */
export async function RecentTrainingsCard({ traineeId, trainsOnline, arboxUserId }: RecentTrainingsCardProps) {
  const today = israelToday();
  // The page checked the caller's scope before rendering; the action checks it again.
  const [result, entrances] = await Promise.all([
    getTrainingHistoryAction(traineeId),
    arboxUserId === null ? [] : loadRecentEntrances(arboxUserId, today),
  ]);
  const entries = result.success ? result.data.entries : [];
  const { next, moreBooked, past } = trainingsOverview(entries, entrances ?? [], PAST_ROWS);
  const line = trainingsLine(historySummary(entries));
  const hasArbox = past.some((training) => training.kind === "arbox");

  return (
    <PlayerCard
      title="אימונים"
      subtitle={line ? (hasArbox ? `ביומן: ${line}` : line) : undefined}
      end={
        <div className="flex shrink-0 items-center gap-4">
          {trainsOnline && <WeekWorkoutsLink traineeId={traineeId} />}
          {entries.length > 0 && <OpenTabLink tab="trainings">כל האימונים</OpenTabLink>}
        </div>
      }
    >
      {!result.success && <p className="text-sm text-destructive">{result.error}</p>}
      {next && <NextTraining entry={next} moreBooked={moreBooked} today={today} />}
      {past.length > 0 && (
        <ul className="-my-1 divide-y divide-forest/10">
          {past.map((training, i) => (
            <PastRow key={training.kind === "calendar" ? training.entry.id : `${training.date}-${i}`} training={training} />
          ))}
        </ul>
      )}
      {result.success && !next && past.length === 0 && entrances !== null && (
        <p className="text-sm text-muted-foreground">
          {arboxUserId === null
            ? "אין אימונים ביומן"
            : `אין אימונים ביומן, ואין כניסות ב-Arbox ב-${RECENT_WINDOW_DAYS} הימים האחרונים`}
        </p>
      )}
      {entrances === null && (
        <p className="text-sm text-muted-foreground">לא הצלחנו לקרוא את הכניסות מ-Arbox, אז מוצגים רק אימונים מהיומן</p>
      )}
    </PlayerCard>
  );
}

const placeOf = (entry: HistoryEntry) => [entry.trainer_names.join(", "), entry.location_he].filter(Boolean).join(" · ");

function NextTraining({ entry, moreBooked, today }: { entry: HistoryEntry; moreBooked: number; today: string }) {
  const place = placeOf(entry);
  return (
    <div className="flex items-center gap-3.5 rounded-xl bg-chip px-3.5 py-3">
      <DayNumber className="text-[26px]">{shortDate(entry.schedule_date)}</DayNumber>
      <div className="min-w-0">
        <p className="text-[13px] text-muted-foreground">
          האימון הבא
          {moreBooked > 0 && ` · ${moreBooked === 1 ? "ועוד אחד שמור" : `ועוד ${moreBooked} שמורים`}`}
        </p>
        <p className="text-[14.5px] font-semibold">
          {gameDayLabel(daysBetween(today, entry.schedule_date))}, {hebrewWeekday(entry.schedule_date)}{" "}
          <span dir="ltr">{entry.start_time.slice(0, 5)}</span>
        </p>
        {place && <p className="text-[13px] text-muted-foreground">{place}</p>}
      </div>
    </div>
  );
}

function PastRow({ training }: { training: PastTraining }) {
  const fromCalendar = training.kind === "calendar";
  const details = fromCalendar ? placeOf(training.entry) : [training.className, "כניסה ב-Arbox"].filter(Boolean).join(" · ");
  const status = fromCalendar ? training.entry.status : "attended";
  return (
    <li className="flex items-center gap-3.5 py-2.5">
      <DayNumber className="w-[52px]">{shortDate(training.date)}</DayNumber>
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">
          {hebrewWeekday(training.date)} {fromCalendar && <span dir="ltr">{training.entry.start_time.slice(0, 5)}</span>}
        </p>
        {details && <p className="truncate text-[13px] text-muted-foreground">{details}</p>}
      </div>
      <StateChip tone={HISTORY_STATUS_TONES[status]}>{HISTORY_STATUS_LABELS[status]}</StateChip>
    </li>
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
