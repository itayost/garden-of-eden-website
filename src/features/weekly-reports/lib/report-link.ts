import "server-only";

import { planTokenSecret } from "@/lib/plans/token-secret";
import { REPORT_TOKEN_TTL_SECONDS, signReportToken, type ReportAudience } from "./report-token";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.edengarden.co.il";

/**
 * The part of a report link after `/report/`: the signed token for the parent
 * or the player, valid 30 days. The player's WhatsApp template carries it in
 * its dynamic URL button. Throws when PLAN_RENEWAL_TOKEN_SECRET is unset.
 */
export function reportLinkCode(
  reportId: string,
  audience: ReportAudience = "parent",
  nowUnix = Math.floor(Date.now() / 1000),
): string {
  return encodeURIComponent(signReportToken(reportId, nowUnix + REPORT_TOKEN_TTL_SECONDS, planTokenSecret(), audience));
}

/**
 * `/report/<token>`: one sent Weekly report, opened by the parent or the
 * player without a login, each on their own page, valid 30 days. Throws when
 * PLAN_RENEWAL_TOKEN_SECRET is unset.
 */
export function buildReportUrl(
  reportId: string,
  audience: ReportAudience = "parent",
  nowUnix = Math.floor(Date.now() / 1000),
): string {
  return `${SITE_URL}/report/${reportLinkCode(reportId, audience, nowUnix)}`;
}
