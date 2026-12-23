import { ARBOX_PAGE_LIMIT, ARBOX_MAX_PAGES } from "./constants";
import { arboxGet, ARBOX_MAX_ATTEMPTS } from "./fetch";

export interface EntranceReportEntry {
  readonly user_id: number | null;
  readonly name: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly class_name: string | null;
  readonly date: string;
  readonly start_time: string;
  readonly location_name: string | null;
}

interface ArboxReportResponse {
  readonly statusCode: number;
  readonly data: readonly EntranceReportEntry[];
  readonly extra: readonly unknown[];
}

/**
 * Every entrance from `from` to `to`. `patient` waits and tries again when
 * Arbox is busy (429) or down (5xx), up to about half a minute a page: for a
 * night job, never for a page someone is waiting on.
 */
export async function fetchEntranceReport(
  from: string,
  to: string,
  options: { patient?: boolean } = {},
): Promise<readonly EntranceReportEntry[]> {
  if (!from || !to || from > to) {
    throw new Error("Invalid date range for entrance report");
  }

  const firstAttempt = options.patient ? 1 : ARBOX_MAX_ATTEMPTS;
  const range = `fromDate=${encodeURIComponent(from)}&toDate=${encodeURIComponent(to)}`;
  let all: readonly EntranceReportEntry[] = [];
  let page = 1;

  while (page <= ARBOX_MAX_PAGES) {
    const { data: entries } = await arboxGet<ArboxReportResponse>(
      `/reports/entranceReport?${range}&page=${page}&limit=${ARBOX_PAGE_LIMIT}`,
      firstAttempt,
    );
    all = [...all, ...entries];
    if (entries.length < ARBOX_PAGE_LIMIT) break;
    page++;
  }

  return all;
}

export function calculateWeeklyAverage(
  totalSessions: number,
  fromDate: string,
  toDate: string,
): number {
  if (totalSessions === 0) return 0;
  const from = new Date(fromDate);
  const to = new Date(toDate);
  const diffMs = to.getTime() - from.getTime();
  if (diffMs < 0) return 0;
  const days = Math.max(1, diffMs / (1000 * 60 * 60 * 24));
  const weeks = days / 7;
  return totalSessions / Math.max(weeks, 1 / 7);
}
