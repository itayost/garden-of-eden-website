import { AlertTriangle } from "lucide-react";
import { LIST_CARD_CLASS, LIST_EMPTY_CLASS } from "@/components/admin/lists/list-styles";
import { DayNumber } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import type { Entry } from "../lib/entries";
import type { RowLine } from "../lib/form-view";

const LINE_TONE: Record<RowLine["tone"], string> = {
  attention: "font-semibold text-attention-ink",
  strong: "font-semibold",
  quiet: "text-muted-foreground",
};

export const entryRowId = (id: string) => `submission-${id}`;

/** Who sent and when; a second line only for what is worth a look. */
export function EntryList({
  entries,
  shownId,
  empty,
  onOpen,
}: {
  entries: readonly Entry[];
  /** The one open beside the list on a computer. */
  shownId: string | null;
  empty: string;
  onOpen: (id: string) => void;
}) {
  return (
    <div className={LIST_CARD_CLASS}>
      {entries.length === 0 ? (
        <p className={LIST_EMPTY_CLASS}>{empty}</p>
      ) : (
        <ul className="divide-y divide-forest/10">
          {entries.map((entry) => (
            <li key={entry.id} id={entryRowId(entry.id)}>
              <button
                type="button"
                onClick={() => onOpen(entry.id)}
                aria-current={entry.id === shownId ? "true" : undefined}
                className={cn(
                  "flex min-h-[68px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-start outline-none transition-colors hover:bg-chip/40 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring",
                  entry.id === shownId && "lg:ring-2 lg:ring-inset lg:ring-forest",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[15px] font-bold">{entry.name}</span>
                  {entry.lines.length > 0 && <Lines lines={entry.lines} />}
                </span>
                <span className="shrink-0 text-start">
                  <DayNumber className="block">{entry.day ?? "-"}</DayNumber>
                  {entry.time && (
                    <span className="mt-0.5 block text-[13px] tabular-nums text-muted-foreground">{entry.time}</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Lines({ lines }: { lines: readonly RowLine[] }) {
  return (
    <span className="line-clamp-2 text-[13.5px]">
      {lines.map((line, index) => (
        <span key={line.text}>
          {index > 0 && <span className="text-muted-foreground"> · </span>}
          <span className={LINE_TONE[line.tone]}>
            {line.tone === "attention" && (
              <AlertTriangle className="me-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
            )}
            {line.text}
          </span>
        </span>
      ))}
    </span>
  );
}
