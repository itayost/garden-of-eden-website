import { cn } from "@/lib/utils";
import { lastTrainedLabel } from "../lib/labels";

export interface LastTrainedData {
  readonly lastTrained: Readonly<Record<string, string>>;
  readonly today: string;
}

/** The retention "אימון אחרון" cell: the day, how long ago, marked once two weeks have passed. */
export function LastTrainedCell({ profileId, data }: { profileId: string | null; data: LastTrainedData }) {
  const label = lastTrainedLabel(profileId, data.lastTrained, data.today);
  if (label === null) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="whitespace-nowrap">
      {label.date && <div className="tabular-nums">{label.date}</div>}
      <div className={cn("text-xs", label.away ? "font-semibold text-destructive" : "text-muted-foreground")}>
        {label.ago}
      </div>
    </div>
  );
}
