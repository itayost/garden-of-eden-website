import { DayNumber, PlayerCard } from "@/features/player-page/components/PlayerCard";
import { getUserNextGameForAdmin } from "@/lib/actions/admin-next-games-list";
import { daysUntilGame, gameDayLabel } from "@/features/next-game/lib/format";
import { hebrewWeekday } from "@/lib/utils/date";
import { shortDate } from "@/lib/utils/iso-date";

interface NextGameAdminCardProps {
  userId: string;
}

export async function NextGameAdminCard({ userId }: NextGameAdminCardProps) {
  const game = await getUserNextGameForAdmin(userId);

  return (
    <PlayerCard title="המשחק הבא">
      {game ? (
        <div className="flex items-center gap-3.5">
          <DayNumber className="text-[32px]">{shortDate(game.game_date)}</DayNumber>
          <div className="min-w-0">
            <p className="break-words text-[14.5px] font-semibold">נגד {game.opponent}</p>
            <p className="text-[13px] text-muted-foreground">
              {hebrewWeekday(game.game_date)}, {gameDayLabel(daysUntilGame(game.game_date))}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">לא הוצהר משחק קרוב</p>
      )}
    </PlayerCard>
  );
}
