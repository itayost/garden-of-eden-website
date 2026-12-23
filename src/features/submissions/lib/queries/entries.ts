import "server-only";

import { israelToday } from "@/lib/utils/tasks";
import { formEntries, reportEntries, type Entry } from "../entries";
import type { SubmissionTab } from "../kinds";
import type { PaginatedResult, SubmissionQueryParams } from "../types";
import { formsPage } from "./forms";
import { shiftReportsPage, traineeNamesOf } from "./shift-reports";

/** One page of a tab of the submissions screen, ready to list and to open. */
export async function entriesPage(
  tab: SubmissionTab,
  params: SubmissionQueryParams,
  viewerId: string,
): Promise<PaginatedResult<Entry>> {
  const today = israelToday();
  if (tab === "shift-reports") {
    const { items, total } = await shiftReportsPage(params);
    return { items: reportEntries(items, await traineeNamesOf(items), { id: viewerId, today }), total };
  }
  const { items, total } = await formsPage(tab, params);
  return { items: formEntries(tab, items, today), total };
}
