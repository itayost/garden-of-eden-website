import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { getTraineeCheckinsAction } from "../lib/actions/staff-checkins";
import { CheckinRows } from "./CheckinRows";

/** The trainee page's last two weeks of Check-ins. */
export async function TraineeCheckinsCard({ traineeId }: { traineeId: string }) {
  const result = await getTraineeCheckinsAction(traineeId);
  return (
    <PlayerCard title="צ׳ק-אין יומי">
      {!result.success ? (
        <p className="text-sm text-destructive">{result.error}</p>
      ) : result.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">עוד לא מולא צ׳ק-אין בשבועיים האחרונים</p>
      ) : (
        <CheckinRows checkins={result.data} />
      )}
    </PlayerCard>
  );
}
