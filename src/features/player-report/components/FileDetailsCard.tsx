import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { israelDateStr } from "@/lib/utils/israel-time";
import { shortDateYear } from "@/lib/utils/iso-date";
import { POSITION_LABELS_HE, type PlayerPosition } from "@/types/player-stats";
import type { ReportData } from "../types";

/** The player's facts as the file prints them. */
export function FileDetailsCard({ profile, attendance }: Pick<ReportData, "profile" | "attendance">) {
  const facts = [
    ["תאריך לידה", profile.birthdate && shortDateYear(profile.birthdate)],
    ["עמדה", profile.position && (POSITION_LABELS_HE[profile.position as PlayerPosition] ?? profile.position)],
    ["מועדון", profile.club],
    ["הצטרף", profile.created_at && shortDateYear(israelDateStr(profile.created_at))],
    ["הגעה", attendance ? `${Number(attendance.weeklyAverage.toFixed(1))} בשבוע` : "לא זמין"],
  ];
  return (
    <section data-testid="report-details">
      <PlayerCard title="פרטים בקובץ">
        <dl className="divide-y divide-forest/10 text-[14.5px]">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words text-end font-bold">
                {value || <span className="font-normal text-muted-foreground">-</span>}
              </dd>
            </div>
          ))}
        </dl>
      </PlayerCard>
    </section>
  );
}
