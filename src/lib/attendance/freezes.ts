/**
 * The Freezes of many Trainees, through the service role, as day spans.
 */
import "server-only";

import { readInChunks } from "@/lib/supabase/in-chunks";
import { groupBy, unique } from "@/lib/utils/collections";
import { israelDateStr } from "@/lib/utils/israel-time";
import { must, type Db } from "./read";
import type { FreezeSpan } from "./types";

const FREEZE_SELECT = "id, starts_on, ends_on, ended_at, plan:trainee_plans!inner(profile_id)";

/**
 * The Freezes of these Trainees that start on or before `startsOnOrBefore`,
 * by Trainee. Whether one touches a given period is the caller's rule.
 */
export async function loadFreezeSpans(
  db: Db,
  traineeIds: readonly string[],
  startsOnOrBefore: string,
): Promise<Map<string, FreezeSpan[]>> {
  const rows = must(
    "plan_freezes",
    await readInChunks(unique(traineeIds), "plan.profile_id", () =>
      db.from("plan_freezes").select(FREEZE_SELECT).lte("starts_on", startsOnOrBefore).order("id"),
    ),
  );
  const spans = rows.map((row) => ({
    traineeId: row.plan.profile_id,
    span: {
      startsOn: row.starts_on,
      endsOn: row.ends_on,
      endedOn: row.ended_at === null ? null : israelDateStr(row.ended_at),
    } satisfies FreezeSpan,
  }));
  return new Map(
    [...groupBy(spans, (s) => s.traineeId)].map(([traineeId, items]) => [traineeId, items.map((i) => i.span)]),
  );
}
