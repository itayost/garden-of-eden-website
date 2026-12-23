import { createHmac } from "crypto";
import { safeEqualUtf8 } from "@/lib/security/safe-equal";
import { UUID_REGEX } from "@/lib/validations/common";

/**
 * The parent and the player each open one Weekly report without a login, from
 * a WhatsApp link. The token is `<prefix>.<id>.<expiry>.<mac>`: `report` for
 * the parent (unchanged, so links already sent still open) and `player` for
 * the player, each with its own MAC domain, so neither link opens the other's
 * page. Signed with the same secret as the renewal links (planTokenSecret()),
 * and kept apart from them twice: its four parts never pass
 * verifyRenewalToken() (three parts), and its MAC covers
 * `<domain>.<id>.<expiry>`, so no renewal or trainee MAC can be moved under a
 * report prefix. Never the renewal token's `t-` subject, which a purchase link
 * would accept. Pure: the caller passes the clock and the secret.
 */
export const REPORT_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export type ReportAudience = "parent" | "player";

const AUDIENCES: Readonly<Record<ReportAudience, { prefix: string; domain: string }>> = {
  parent: { prefix: "report", domain: "weekly-report" },
  player: { prefix: "player", domain: "weekly-report-player" },
};

/** A positive whole number of seconds, spelled one way only. */
const EXPIRY_PATTERN = /^[1-9]\d*$/;

function mac(audience: ReportAudience, reportId: string, expiresAt: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(`${AUDIENCES[audience].domain}.${reportId}.${expiresAt}`)
    .digest("hex");
}

function audienceOf(prefix: string): ReportAudience | null {
  if (prefix === AUDIENCES.parent.prefix) return "parent";
  if (prefix === AUDIENCES.player.prefix) return "player";
  return null;
}

export function signReportToken(
  reportId: string,
  expiresAtUnix: number,
  secret: string,
  audience: ReportAudience = "parent",
): string {
  return `${AUDIENCES[audience].prefix}.${reportId}.${expiresAtUnix}.${mac(audience, reportId, expiresAtUnix, secret)}`;
}

/**
 * The player's WhatsApp template was approved with its placeholder typed into
 * the button's fixed address, so every link it sends reads
 * `/report/{{1}}<token>`. The page drops it, so links already sent open too.
 */
const TEMPLATE_PLACEHOLDER = "{{1}}";

/** The token of a decoded `/report/` path segment, without the template's stray placeholder. */
export function reportTokenOf(segment: string): string {
  return segment.startsWith(TEMPLATE_PLACEHOLDER) ? segment.slice(TEMPLATE_PLACEHOLDER.length) : segment;
}

/** The report id and whose page it opens, for a valid, unexpired token; else null. */
export function verifyReportToken(
  token: string,
  nowUnix: number,
  secret: string,
): { reportId: string; audience: ReportAudience } | null {
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [prefix, reportId, expiresRaw, signature] = parts;
  const audience = audienceOf(prefix);
  if (audience === null) return null;
  if (!UUID_REGEX.test(reportId)) return null;

  if (!EXPIRY_PATTERN.test(expiresRaw)) return null;
  const expiresAt = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= nowUnix) return null;

  if (!safeEqualUtf8(signature, mac(audience, reportId, expiresAt, secret))) return null;
  return { reportId, audience };
}
