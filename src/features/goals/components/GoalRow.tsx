import { EntryMenu } from "@/features/player-page/components/EntryMenu";
import { shortDate } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { PlayerGoalWithProgress } from "../types";

/** One goal in the staff card: what is asked, how far along, and deleting it behind "...". */
export function GoalRow({ goal, onDelete }: { goal: PlayerGoalWithProgress; onDelete: () => void }) {
  return (
    <li className="flex items-center gap-2 py-2.5">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[14.5px]">
          <span className="font-semibold">{goal.metric_label_he}</span>
          <span className="tabular-nums text-muted-foreground">
            {goal.is_achieved || goal.current_value === null
              ? `יעד ${goal.target_value} ${goal.unit}`
              : `עכשיו ${goal.current_value}, יעד ${goal.target_value} ${goal.unit}`}
          </span>
        </div>
        {goal.achieved_at ? (
          <p className="text-[13.5px] font-semibold text-done-ink">
            הושג ב-{shortDate(israelDateStr(goal.achieved_at))}
            {goal.achieved_value !== null && `, ${goal.achieved_value} ${goal.unit}`}
          </p>
        ) : (
          <div
            role="progressbar"
            aria-label={`התקדמות ביעד ${goal.metric_label_he}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={goal.progress_percentage}
            className="h-2 overflow-hidden rounded-full bg-chip"
          >
            <div className="h-full rounded-full bg-done-ink" style={{ width: `${goal.progress_percentage}%` }} />
          </div>
        )}
      </div>
      <EntryMenu name={`יעד ${goal.metric_label_he}`} onDelete={onDelete} />
    </li>
  );
}
