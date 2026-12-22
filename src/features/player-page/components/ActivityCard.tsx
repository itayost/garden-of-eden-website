import { loadActivity } from "../lib/load-activity";
import { ActivityList } from "./ActivityList";
import { PlayerCard } from "./PlayerCard";

const FIRST_ROWS = 10;

/** What was done on the account, by whom and when. Admins only: the page decides. */
export async function ActivityCard({ userId }: { userId: string }) {
  const page = await loadActivity(userId, FIRST_ROWS);
  return (
    <PlayerCard title="היסטוריה">
      {page === null ? (
        <p className="text-sm text-destructive">לא הצלחנו לטעון את ההיסטוריה. רעננו את הדף.</p>
      ) : page.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">עוד לא נרשמה כאן פעולה</p>
      ) : (
        <ActivityList userId={userId} first={page.items} total={page.total} />
      )}
    </PlayerCard>
  );
}
