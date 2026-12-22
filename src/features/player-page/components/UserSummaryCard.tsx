import type { ReactNode } from "react";
import { StatusBadge } from "@/components/ui/badges";
import type { Profile } from "@/types/database";
import { formatDate } from "@/lib/utils/date";
import { PlayerCard } from "./PlayerCard";

/** The account's own facts: status, dates, and whether the welcome message went out. */
export function UserSummaryCard({ user }: { user: Profile }) {
  return (
    <PlayerCard title="סיכום משתמש">
      <dl className="space-y-3 text-sm">
        <Row label="סטטוס">
          <StatusBadge isActive={user.is_active} />
        </Row>
        <Row label="נרשם בתאריך">{formatDate(user.created_at)}</Row>
        {user.updated_at && <Row label="עודכן לאחרונה">{formatDate(user.updated_at)}</Row>}
        <Row label="פרופיל הושלם">{user.profile_completed ? "כן" : "לא"}</Row>
        <Row label="הודעת ברוכים הבאים">
          {user.welcome_message_sent_at ? `נשלחה ${formatDate(user.welcome_message_sent_at)}` : "לא נשלחה"}
        </Row>
      </dl>
    </PlayerCard>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
