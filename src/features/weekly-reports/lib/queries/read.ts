/**
 * What the weekly report loaders share: the service-role client type and the
 * rule that a failed read throws with the table's name. A job that silently
 * writes half a report is worse than a job that stops and logs.
 */
import "server-only";

import { mustRead } from "@/lib/supabase/must-read";

export type { Db } from "@/lib/supabase/must-read";

/** The rows of a finished read, or a logged and thrown failure naming the table. */
export const must = mustRead("weekly-reports", "Weekly reports");

export { groupBy, unique } from "@/lib/utils/collections";
