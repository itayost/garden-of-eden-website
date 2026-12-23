import Link from "next/link";
import type { ReactNode } from "react";
import { RECENT_WINDOW_DAYS } from "@/lib/attendance/recent";
import { loadPlayerTrainings } from "../lib/load-trainings";
import { trainingsLine } from "../lib/trainings";
import { CARD_LINK_CLASS, PlayerCard } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";
import { BookedTraining, PastTrainingRow } from "./TrainingRows";

const PAST_ROWS = 4;

interface RecentTrainingsCardProps {
  traineeId: string;
  trainsOnline: boolean;
  /** Null when the trainee is not in Arbox. */
  arboxUserId: number | null;
}

/** The overview's trainings: the next one, and the latest that already happened. */
export async function RecentTrainingsCard({ traineeId, trainsOnline, arboxUserId }: RecentTrainingsCardProps) {
  const { today, upcoming, past, arbox, error } = await loadPlayerTrainings(traineeId, arboxUserId, trainsOnline);
  const [next, ...later] = upcoming;
  const moreBooked = later.length === 0 ? "" : later.length === 1 ? " · ועוד אחד שמור" : ` · ועוד ${later.length} שמורים`;

  return (
    <PlayerCard
      title="אימונים"
      subtitle={trainingsLine(past) || undefined}
      end={
        <div className="flex shrink-0 items-center gap-4">
          {trainsOnline && <WeekWorkoutsLink traineeId={traineeId}>אימוני השבוע</WeekWorkoutsLink>}
          {(next || past.length > 0) && <OpenTabLink tab="trainings">כל האימונים</OpenTabLink>}
        </div>
      }
    >
      {error && <p className="text-sm text-destructive">{error}</p>}
      {next && <BookedTraining entry={next} today={today} next label={`האימון הבא${moreBooked}`} />}
      {past.length > 0 && (
        <ul className="-my-1 divide-y divide-forest/10">
          {past.slice(0, PAST_ROWS).map((training) => (
            <li key={training.id}>
              <PastTrainingRow training={training} />
            </li>
          ))}
        </ul>
      )}
      {!error && !next && past.length === 0 && arbox !== "failed" && (
        <p className="text-sm text-muted-foreground">{noTrainingsText(arbox === "read", trainsOnline)}</p>
      )}
      {arbox === "failed" && <ArboxFailedNote />}
    </PlayerCard>
  );
}

export function noTrainingsText(inArbox: boolean, trainsOnline: boolean): string {
  if (inArbox) return `אין אימונים ביומן, ואין כניסות ב-Arbox ב-${RECENT_WINDOW_DAYS} הימים האחרונים`;
  return trainsOnline ? "עוד אין אימונים שהיו, ביומן או באונליין" : "אין אימונים ביומן";
}

export function ArboxFailedNote() {
  return <p className="text-sm text-muted-foreground">לא הצלחנו לקרוא את הכניסות מ-Arbox, אז הן חסרות כאן</p>;
}

/** An online or hybrid trainee has no calendar Slot to open the builder from, so the page links to their week. */
export function WeekWorkoutsLink({ traineeId, children }: { traineeId: string; children: ReactNode }) {
  return (
    <Link href={`/admin/schedule/session/${traineeId}`} className={CARD_LINK_CLASS}>
      {children}
    </Link>
  );
}
