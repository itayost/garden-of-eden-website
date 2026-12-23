import type { ReactNode } from "react";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { Profile } from "@/types/database";
import { PlayerCard, StateChip } from "./PlayerCard";

const day = (timestamp: string) => shortDateYear(israelDateStr(timestamp));

/** When the account was opened and whether the welcome went out; an unfinished profile only when it is. */
export function AccountFacts({ user }: { user: Profile }) {
  return (
    <dl className="space-y-2 text-sm">
      <Fact label="נרשם">{user.created_at ? day(user.created_at) : "לא ידוע"}</Fact>
      <Fact label="הודעת ברוכים הבאים">
        {user.welcome_message_sent_at ? `נשלחה ${day(user.welcome_message_sent_at)}` : "לא נשלחה"}
      </Fact>
      {!user.profile_completed && <Fact label="פרופיל">עוד לא הושלם</Fact>}
    </dl>
  );
}

/** The account as a Trainer sees it, with nothing to change. */
export function AccountFactsCard({ user }: { user: Profile }) {
  return (
    <PlayerCard title="חשבון" end={<StateChip tone={user.is_active ? "done" : "danger"}>{user.is_active ? "פעיל" : "כבוי"}</StateChip>}>
      <AccountFacts user={user} />
    </PlayerCard>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
