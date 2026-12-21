/**
 * The player summary's "סיכום / הערות נוספות" when staff have not written one:
 * the Weekly reports the family was sent in the chosen dates, so a player no
 * coach wrote about still gets a summary (Eden, 2026-12-15). Pure.
 */
import { fillName } from "@/features/weekly-reports/lib/fill-name";
import { reportWeekLabel } from "@/features/weekly-reports/lib/report-week";
import { MAX_SUMMARY_LENGTH } from "./summary-length";

export interface SentWeeklyText {
  /** The Report week's Friday. */
  readonly weekStart: string;
  readonly parentText: string | null;
  readonly playerText: string | null;
}

const SEPARATOR = "\n\n";

/**
 * Each sent report as "דוח שבועי <week>:" and its text, oldest week first.
 * The parent text tells about the player in the third person, as a summary
 * does; the player text stands in when it is empty. When all of them would be
 * longer than a summary may be saved, the newest weeks that fit are kept.
 */
export function weeklyReportsSummary(
  reports: readonly SentWeeklyText[],
  firstName: string,
): string {
  const newestFirst = reports
    .map((report) => ({
      weekStart: report.weekStart,
      text: report.parentText?.trim() || report.playerText?.trim() || "",
    }))
    .filter((report) => report.text !== "")
    .toSorted((a, b) => b.weekStart.localeCompare(a.weekStart))
    .map(
      (report) =>
        `דוח שבועי ${reportWeekLabel(report.weekStart)}:\n${fillName(report.text, firstName)}`,
    );

  const kept: string[] = [];
  let length = 0;
  for (const block of newestFirst) {
    const added = (kept.length === 0 ? 0 : SEPARATOR.length) + block.length;
    if (length + added > MAX_SUMMARY_LENGTH) break;
    kept.push(block);
    length += added;
  }
  return kept.toReversed().join(SEPARATOR);
}
