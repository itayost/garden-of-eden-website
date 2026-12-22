import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { israelToday } from "@/lib/utils/tasks";
import { getTraineeCheckinsAction } from "../lib/actions/staff-checkins";
import { checkinWeek } from "../lib/week";
import { CheckinRows } from "./CheckinRows";
import { CheckinWeekChart } from "./CheckinWeekChart";

/** The trainee page's last two weeks of Check-ins. */
export async function TraineeCheckinsCard({ traineeId }: { traineeId: string }) {
  const result = await getTraineeCheckinsAction(traineeId);
  return (
    <PlayerCard title="צ׳ק-אין, 7 ימים">
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : result.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">עוד לא מולא צ׳ק-אין בשבועיים האחרונים</p>
      ) : (
        <>
          <CheckinWeekChart week={checkinWeek(result.data, israelToday())} />
          <CheckinRows checkins={result.data} />
        </>
      )}
    </PlayerCard>
  );
}
