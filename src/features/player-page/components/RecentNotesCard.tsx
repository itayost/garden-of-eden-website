import { shortDateIn } from "@/lib/utils/iso-date";
import { israelToday } from "@/lib/utils/tasks";
import { loadPlayerNotes } from "../lib/load-notes";
import { NoteLine } from "./NoteLine";
import { PlayerCard } from "./PlayerCard";
import { OpenTabLink } from "./PlayerTabs";

const REPORTS = 2;

/** The overview's notes: what the coaches wrote in the latest shift reports. */
export async function RecentNotesCard({ traineeId }: { traineeId: string }) {
  const { error, reports } = await loadPlayerNotes(traineeId);
  const today = israelToday();
  return (
    <PlayerCard title="הערות מאמנים" end={reports.length > 0 && <OpenTabLink tab="notes">כל ההערות ({reports.length})</OpenTabLink>}>
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין הערות עדיין</p>
      ) : (
        <ul className="divide-y divide-forest/10">
          {reports.slice(0, REPORTS).map((report) => (
            <li key={report.reportId} className="space-y-1 py-3.5 first:pt-0 last:pb-0">
              <p className="text-[13px] text-muted-foreground">
                {report.trainerName} · {shortDateIn(report.reportDate, today)}
              </p>
              {report.notes.map((note) => (
                <NoteLine key={note.type} note={note} />
              ))}
            </li>
          ))}
        </ul>
      )}
    </PlayerCard>
  );
}
