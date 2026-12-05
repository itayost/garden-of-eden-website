/**
 * What the attendance loaders share: the service-role client type and the
 * rule that a failed read throws with the table's name, so a caller never
 * works on half the rows.
 */
import "server-only";

import { mustRead } from "@/lib/supabase/must-read";

export type { Db } from "@/lib/supabase/must-read";

/** The rows of a finished read, or a logged and thrown failure naming the table. */
export const must = mustRead("attendance", "Attendance");
