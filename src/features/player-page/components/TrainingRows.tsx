import type { ReactNode } from "react";
import { gameDayLabel } from "@/features/next-game/lib/format";
import type { HistoryEntry } from "@/lib/schedule/training-history";
import { cn } from "@/lib/utils";
import { hebrewWeekday } from "@/lib/utils/date";
import { daysBetween, shortDate } from "@/lib/utils/iso-date";
import { trainingChip, type PastTraining } from "../lib/trainings";
import { DayNumber, StateChip } from "./PlayerCard";

const placeOf = (entry: HistoryEntry, branch?: string) =>
  [entry.trainer_names.join(", "), entry.location_he, branch].filter(Boolean).join(" · ");

/** A training still to come; `next` sets the nearest one apart. */
export function BookedTraining({
  entry,
  today,
  next = false,
  label,
  branch,
}: {
  entry: HistoryEntry;
  today: string;
  next?: boolean;
  /** A line above the day, where the card has no title of its own for it. */
  label?: string;
  branch?: string;
}) {
  const place = placeOf(entry, branch);
  return (
    <div className={cn("flex items-center gap-3.5 px-3.5", next ? "rounded-xl bg-chip py-3" : "py-2.5")}>
      <DayNumber className={cn("w-14", next && "text-[26px]")}>{shortDate(entry.schedule_date)}</DayNumber>
      <div className="min-w-0">
        {label && <p className="text-[13px] text-muted-foreground">{label}</p>}
        <p className="text-[14.5px] font-semibold">
          {gameDayLabel(daysBetween(today, entry.schedule_date))}, {hebrewWeekday(entry.schedule_date)}{" "}
          <span dir="ltr">{entry.start_time.slice(0, 5)}</span>
        </p>
        {place && <p className="text-[13px] text-muted-foreground">{place}</p>}
      </div>
    </div>
  );
}

function detailsOf(training: PastTraining, branch?: string): string {
  if (training.kind === "calendar") return placeOf(training.entry, branch);
  if (training.kind === "online") return "אימון אונליין";
  return [training.className, "כניסה ב-Arbox"].filter(Boolean).join(" · ");
}

/** A training that already happened: its day, when and with whom, and how it ended. */
export function PastTrainingRow({ training, branch, end }: { training: PastTraining; branch?: string; end?: ReactNode }) {
  const details = detailsOf(training, branch);
  const chip = trainingChip(training);
  return (
    <span className="flex items-center gap-3.5 py-2.5 text-start">
      <DayNumber className="w-[52px]">{shortDate(training.date)}</DayNumber>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-semibold">
          {hebrewWeekday(training.date)}{" "}
          {training.kind === "calendar" && <span dir="ltr">{training.entry.start_time.slice(0, 5)}</span>}
        </span>
        {details && <span className="block text-[13px] text-muted-foreground">{details}</span>}
      </span>
      <StateChip tone={chip.tone}>{chip.label}</StateChip>
      {end}
    </span>
  );
}
