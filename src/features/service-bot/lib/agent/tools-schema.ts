/**
 * The service bot's tools as the model sees them, and the parsing of what it
 * sends back. The server runs each tool and checks every argument again; the
 * model only asks. Pure.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { LANDING_BRANCHES, landingBranchByKey, type LandingBranchKey } from "@/lib/branches/landing-branches";

const BRANCH = {
  type: "string",
  enum: LANDING_BRANCHES.map((branch) => branch.key),
  description: LANDING_BRANCHES.map((branch) => `${branch.key} = ${branch.nameHe}`).join(", "),
};
const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: "null" }] });

function tool(
  name: string,
  description: string,
  properties: Record<string, unknown>,
): Anthropic.Beta.Messages.BetaTool {
  return {
    name,
    description,
    strict: true,
    input_schema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
  };
}

export const BOT_TOOLS: Anthropic.Beta.Messages.BetaTool[] = [
  tool(
    "get_catalog",
    "The plans a branch sells on the site now: id, name, price in shekels, validity, sessions and a short description. Call it before naming any price or plan.",
    { branch: BRANCH },
  ),
  tool(
    "send_join_link",
    "Adds the site's signup link for a branch, or for one plan of it (a product_id from get_catalog), to your answer. Refused while online signup is closed.",
    { branch: BRANCH, product_id: nullable({ type: "string" }) },
  ),
  tool(
    "create_lead",
    "Records a new interested family for staff to call back, once per conversation. The phone is this conversation's.",
    {
      player_name: { type: "string", description: "The player's name as the customer wrote it." },
      branch: BRANCH,
      birth_year: nullable({ type: "integer", description: "The player's birth year, when the customer said it." }),
      note: nullable({ type: "string", description: "One line on what the family asked about, in Hebrew." }),
    },
  ),
  tool(
    "hand_off",
    "Passes the conversation to staff. The customer gets a fixed message with staff hours, so write nothing else.",
    {
      reason: { type: "string", description: "A few words in Hebrew, such as בקשה לנציג or שאלה על המנוי." },
      summary: { type: "string", description: "What the customer needs, in one or two Hebrew sentences, for staff." },
      branch: nullable(BRANCH),
    },
  ),
];

export type ToolCall =
  | { name: "get_catalog"; branch: LandingBranchKey }
  | { name: "send_join_link"; branch: LandingBranchKey; productId: string | null }
  | { name: "create_lead"; playerName: string; branch: LandingBranchKey; birthYear: number | null; note: string | null }
  | { name: "hand_off"; reason: string; summary: string; branch: LandingBranchKey | null };

type Json = Record<string, unknown>;

const branchOf = (value: unknown): LandingBranchKey | null =>
  typeof value === "string" ? (landingBranchByKey(value)?.key ?? null) : null;
const textOf = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);

/** A tool call the server may run, or null for an unknown tool or arguments that do not fit. */
export function parseToolCall(name: string, input: unknown): ToolCall | null {
  const args: Json = typeof input === "object" && input !== null ? (input as Json) : {};
  const branch = branchOf(args.branch);
  if (name === "get_catalog") return branch ? { name, branch } : null;
  if (name === "send_join_link") return branch ? { name, branch, productId: textOf(args.product_id) } : null;
  if (name === "create_lead") {
    const playerName = textOf(args.player_name);
    const year = args.birth_year;
    const birthYear = typeof year === "number" && Number.isInteger(year) && year >= 1990 && year <= 2030 ? year : null;
    if (!playerName || !branch) return null;
    return { name, playerName: playerName.slice(0, 100), branch, birthYear, note: textOf(args.note)?.slice(0, 500) ?? null };
  }
  if (name === "hand_off") {
    return {
      name,
      reason: textOf(args.reason)?.slice(0, 200) ?? "העברה לצוות",
      summary: textOf(args.summary)?.slice(0, 2000) ?? "",
      branch: branchOf(args.branch),
    };
  }
  return null;
}
