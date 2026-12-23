import { DayNumber } from "@/features/player-page/components/PlayerCard";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { shortDateIn } from "@/lib/utils/iso-date";
import { LEAD_CONTACT_TYPE_LABELS, LEAD_OUTCOME_LABELS, type LeadContactLog } from "@/types/leads";

/** Every contact with the lead, the newest first: when, how it went and who spoke. */
export function LeadContactTimeline({ entries, today }: { entries: readonly LeadContactLog[]; today: string }) {
  if (entries.length === 0) {
    return <p className="py-3 text-center text-sm text-muted-foreground">אין רישומי יצירת קשר</p>;
  }
  return (
    <ul className="divide-y divide-forest/10">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-4 py-3">
          <DayNumber className="min-w-10 pt-0.5">{shortDateIn(israelDateStr(entry.created_at), today)}</DayNumber>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold leading-snug">
              {LEAD_CONTACT_TYPE_LABELS[entry.contact_type]}
              {entry.outcome && ` · ${LEAD_OUTCOME_LABELS[entry.outcome]}`}
            </p>
            {entry.notes && <p className="whitespace-pre-line break-words text-sm">{entry.notes}</p>}
            <p className="text-[13px] tabular-nums text-muted-foreground">
              {[entry.rep && `נציג: ${entry.rep}`, israelClock(entry.created_at)].filter(Boolean).join(" · ")}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
