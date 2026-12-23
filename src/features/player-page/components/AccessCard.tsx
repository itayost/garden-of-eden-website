import type { ReactNode } from "react";
import type { CourseAccessContext } from "@/features/course/lib/course-access-rule";
import { courseViewerFromProfile } from "@/features/course/lib/course-viewer";
import { appAccessStatus, arboxAccess, courseAccessStatus, type AccessStatus } from "@/lib/access/access-status";
import { parseAccessOverride, type AccessFacts } from "@/lib/access/course-access";
import { israelDateStr } from "@/lib/utils/israel-time";
import type { Profile } from "@/types/database";
import { AppAccessButton } from "./AppAccessButton";
import { CourseAccessButton } from "./CourseAccessButton";
import { PlayerCard, StateChip } from "./PlayerCard";

/**
 * What the trainee can reach and why: the app, and the courses. Admins change
 * both; a Trainer sees the courses only, as before.
 */
export function AccessCard({ player, ctx, isAdmin }: { player: Profile; ctx: CourseAccessContext; isAdmin: boolean }) {
  const facts: AccessFacts = {
    arboxPaidTraining: player.arbox_paid_training,
    arboxBoughtCourse: player.arbox_bought_course,
    accessOverride: parseAccessOverride(player.access_override),
  };
  const syncedOn = player.arbox_access_synced_at ? israelDateStr(player.arbox_access_synced_at) : null;
  const until = player.course_access_until;

  return (
    <PlayerCard title="מה פתוח לו">
      <div className="-my-3 divide-y divide-forest/10">
        {isAdmin && (
          <AccessRow label="האפליקציה" status={appAccessStatus(facts, { userId: player.arbox_user_id, syncedOn }, ctx.today)}>
            <AppAccessButton
              userId={player.id}
              current={facts.accessOverride}
              byArbox={arboxAccess(facts, player.arbox_user_id !== null)}
            />
          </AccessRow>
        )}
        <AccessRow label="קורסים" status={courseAccessStatus(courseViewerFromProfile(player), ctx)}>
          {isAdmin && (
            <CourseAccessButton userId={player.id} until={until !== null && until >= ctx.today ? until : null} today={ctx.today} />
          )}
        </AccessRow>
      </div>
    </PlayerCard>
  );
}

function AccessRow({ label, status, children }: { label: string; status: AccessStatus; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0 space-y-0.5">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <p className="flex flex-wrap items-center gap-2 text-[15.5px] font-bold">
          {status.state}
          {status.manual && <StateChip>נקבע ידנית</StateChip>}
        </p>
        <p className="text-sm text-muted-foreground">{status.why}</p>
      </div>
      {children}
    </div>
  );
}
