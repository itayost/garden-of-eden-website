import { cn } from "@/lib/utils";
import { lastTrainedLabel } from "../lib/labels";

export interface LastTrainedData {
  readonly lastTrained: Readonly<Record<string, string>>;
  readonly today: string;
}

interface LastTrainedCellProps {
  profileId: string | null;
  data: LastTrainedData;
  /** In one line, for a card's facts. */
  inline?: boolean;
}

/** The retention "אימון אחרון" cell: the day, and how long ago once two weeks have passed. */
export function LastTrainedCell({ profileId, data, inline = false }: LastTrainedCellProps) {
  const label = lastTrainedLabel(profileId, data.lastTrained, data.today);
  if (label === null) return <span className="text-muted-foreground">-</span>;
  return (
    <span className="inline-block whitespace-nowrap" title={label.ago}>
      {label.date && <span className="tabular-nums">{label.date}</span>}
      {inline && label.date && label.away && ", "}
      {label.away && (
        <span className={cn("text-[13px] font-semibold text-destructive", !inline && "block")}>{label.ago}</span>
      )}
    </span>
  );
}
