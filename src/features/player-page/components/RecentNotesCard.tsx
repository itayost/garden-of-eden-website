import { TriangleAlert } from "lucide-react";
import { getTraineeNotes } from "@/lib/actions/admin-user-notes";
import { shortDate } from "@/lib/utils/iso-date";
import { NOTE_CATEGORY_LABELS, type NoteCategoryType } from "@/lib/utils/trainee-notes";
import { PlayerCard, StateChip } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";

const REPORTS = 2;
/** What a coach must know before the next training. */
const MARKED: ReadonlySet<NoteCategoryType> = new Set(["injuries", "limitations"]);

/** The overview's notes: what the coaches wrote in the latest shift reports. */
export async function RecentNotesCard({ traineeId }: { traineeId: string }) {
  const { error, data } = await getTraineeNotes(traineeId);
  return (
    <PlayerCard title="הערות מאמנים" end={data.length > 0 && <OpenTabLink tab="notes">כל ההערות ({data.length})</OpenTabLink>}>
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין הערות עדיין</p>
      ) : (
        <ul className="divide-y divide-forest/10">
          {data.slice(0, REPORTS).map((report) => (
            <li key={report.reportId} className="space-y-1 py-3.5 first:pt-0 last:pb-0">
              <p className="text-[13px] text-muted-foreground">
                {report.trainerName} · {shortDate(report.reportDate)}
              </p>
              {report.notes.map((note) => {
                const text = [note.achievementCategories?.join(", "), note.details].filter(Boolean).join(" · ");
                if (MARKED.has(note.type)) {
                  return (
                    <div key={note.type} className="space-y-1">
                      <StateChip tone="attention">
                        <TriangleAlert className="me-1 size-3.5" aria-hidden="true" />
                        {NOTE_CATEGORY_LABELS[note.type]}
                      </StateChip>
                      {text && <p className="max-w-[65ch] whitespace-pre-line break-words text-[14.5px]">{text}</p>}
                    </div>
                  );
                }
                return (
                  <p key={note.type} className="max-w-[65ch] whitespace-pre-line break-words text-[14.5px]">
                    <span className="font-semibold">{NOTE_CATEGORY_LABELS[note.type]}</span>
                    {text && `: ${text}`}
                  </p>
                );
              })}
            </li>
          ))}
        </ul>
      )}
    </PlayerCard>
  );
}
