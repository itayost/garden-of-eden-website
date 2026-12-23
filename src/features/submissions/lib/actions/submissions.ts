"use server";

import { verifyAdminOrTrainer } from "@/lib/actions/shared/verify-admin";
import type { Entry } from "../entries";
import { csvText, formCsvRows, reportCsvRows } from "../export-rows";
import { SUBMISSION_TABS, type SubmissionTab } from "../kinds";
import { entriesPage } from "../queries/entries";
import { allForms } from "../queries/forms";
import { allShiftReports, traineeNamesOf } from "../queries/shift-reports";
import type { PaginatedResult, SubmissionFilters, SubmissionQueryParams } from "../types";

const EMPTY = { items: [], total: 0 };

/** A page of one tab of the submissions screen, from the caller's branches. */
export async function getSubmissionsAction(
  tab: SubmissionTab,
  params: SubmissionQueryParams,
): Promise<PaginatedResult<Entry>> {
  const { error, user } = await verifyAdminOrTrainer();
  if (error || !SUBMISSION_TABS.includes(tab)) return EMPTY;
  return entriesPage(tab, params, user!.id);
}

/** The whole filtered list of a tab as a CSV file's text; null when it could not be read. */
export async function exportSubmissionsAction(tab: SubmissionTab, filters: SubmissionFilters): Promise<string | null> {
  const { error } = await verifyAdminOrTrainer();
  if (error || !SUBMISSION_TABS.includes(tab)) return null;
  try {
    if (tab === "shift-reports") {
      const reports = await allShiftReports(filters);
      return csvText(reportCsvRows(reports, await traineeNamesOf(reports)));
    }
    return csvText(formCsvRows(tab, await allForms(tab, filters)));
  } catch (readError) {
    console.error("Submissions export error:", readError);
    return null;
  }
}
