/**
 * One bot turn: the model reads the conversation, may call tools, and ends
 * with an answer, a handoff or a failure. A Messages API loop the server
 * owns: it runs each tool, adds the links tools give itself, and checks the
 * answer (bot/answer-check.ts) before anything goes out. An answer that
 * fails the check is written once more with the problems named; failing
 * again passes the conversation to staff.
 *
 * Nothing about the request is logged: it holds what the customer wrote.
 */
import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { LandingBranchKey } from "@/lib/branches/landing-branches";
import { shekelAmounts, shownBlurb } from "@/lib/plans/blurb";
import { apiErrorLabel } from "@/features/weekly-reports/lib/writer/client";
import { servedBlocks } from "@/features/weekly-reports/lib/writer/direct";
import { answerProblems, withLinks } from "../bot/answer-check";
import type { NewLead } from "../bot/lead-handoff";
import { BOT_INSTRUCTIONS } from "./instructions";
import { botRequest, type BotModel } from "./request";
import { runTool } from "./tools";
import type { BotContext, ToolResult } from "./tool-result";
import { parseToolCall, type ToolCall } from "./tools-schema";

type Message = Anthropic.Beta.Messages.BetaMessageParam;

export type AgentOutcome =
  /** lead: a new lead create_lead added in this turn, so the answer goes out with a handoff. */
  | { readonly kind: "answer"; readonly text: string; readonly lead: NewLead | null }
  | { readonly kind: "handoff"; readonly reason: string; readonly summary: string; readonly branch: LandingBranchKey | null }
  | { readonly kind: "failed"; readonly why: string };

/** Model calls a turn may make: tools, then the answer, then one rewrite. */
const MAX_CALLS = 6;

export interface AgentInput {
  readonly client: Anthropic;
  readonly model: BotModel;
  readonly history: readonly Message[];
  readonly context: BotContext;
  /** Who writes from the number (identify.ts), sent after the cached instructions. */
  readonly contactNote: string;
  /** No model call starts after this time (ms since the epoch). */
  readonly deadline: number;
}

const INSTRUCTION_AMOUNTS = shekelAmounts(BOT_INSTRUCTIONS);

/** The amounts an answer may name: catalog prices, amounts in the plans' own words, and the knowledge's. */
function knownAmounts(context: BotContext): number[] {
  const products = [...context.catalog.catalogs.values()].flat();
  return [
    ...products.map((product) => product.price_ils),
    ...products.flatMap((product) => shekelAmounts(`${shownBlurb(product.blurb_he) ?? ""} ${product.gift_he ?? ""}`)),
    ...INSTRUCTION_AMOUNTS,
  ];
}

const NOT_PARSED: ToolResult = { content: "קריאה לא תקינה", isError: true, link: null };

/** A tool call's key: the same call twice in a turn runs once (a renewal link spends a daily request). */
const callKey = (parsed: ToolCall) => JSON.stringify(parsed);

const resultBlock = (use: Anthropic.Beta.Messages.BetaToolUseBlock, result: ToolResult) => ({
  type: "tool_result" as const,
  tool_use_id: use.id,
  content: result.content,
  is_error: result.isError,
});

export async function runAgent(input: AgentInput): Promise<AgentOutcome> {
  const { client, model, context } = input;
  let messages: Message[] = [...input.history];
  let rewritten = false;
  let done: ReadonlyMap<string, ToolResult> = new Map();
  const amounts = knownAmounts(context);

  for (let call = 0; call < MAX_CALLS; call++) {
    if (Date.now() > input.deadline) return { kind: "failed", why: "out of time" };
    let reply: Anthropic.Beta.Messages.BetaMessage;
    try {
      reply = await client.beta.messages.create(botRequest(model, messages, input.contactNote));
    } catch (error) {
      return { kind: "failed", why: `api ${apiErrorLabel(error)}` };
    }
    if (reply.stop_reason === "refusal") return { kind: "failed", why: "refusal" };
    if (reply.stop_reason === "max_tokens") return { kind: "failed", why: "max_tokens" };

    const served = servedBlocks(reply.content);
    const uses = served.filter((block): block is Anthropic.Beta.Messages.BetaToolUseBlock => block.type === "tool_use");
    if (uses.length > 0) {
      const calls = uses.map((use) => ({ use, parsed: parseToolCall(use.name, use.input) }));
      // One at a time and in order, the other calls before a hand_off: a lead asked for with it is kept.
      let results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
      for (const { use, parsed } of calls) {
        if (parsed?.name === "hand_off") continue;
        const earlier = parsed ? done.get(callKey(parsed)) : undefined;
        let result: ToolResult;
        try {
          result = !parsed ? NOT_PARSED : (earlier ?? (await runTool(context, parsed)));
        } catch (error) {
          return { kind: "failed", why: `tool ${use.name}: ${error instanceof Error ? error.message : String(error)}` };
        }
        results = [...results, resultBlock(use, result)];
        if (parsed && !earlier) done = new Map([...done, [callKey(parsed), result]]);
      }
      const handoff = calls.find(({ parsed }) => parsed?.name === "hand_off")?.parsed;
      if (handoff?.name === "hand_off") return { kind: "handoff", ...handoff };
      // The whole reply goes back as it came, fallback blocks in place.
      messages = [...messages, { role: "assistant", content: reply.content }, { role: "user", content: results }];
      continue;
    }

    const written = served
      .filter((block): block is Anthropic.Beta.Messages.BetaTextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();
    const text = withLinks(written, [...done.values()].flatMap((result) => result.link ?? []));
    const problems = answerProblems(text, amounts);
    if (problems.length === 0) {
      return { kind: "answer", text, lead: [...done.values()].find((result) => result.lead)?.lead ?? null };
    }
    if (rewritten) {
      return { kind: "handoff", reason: "תשובת הבוט לא עברה בדיקה", summary: problems.join("; "), branch: null };
    }
    rewritten = true;
    // The rejected draft never joins the history: a note after the last turn asks for it again.
    messages = [
      ...messages,
      {
        role: "system",
        content: `התשובה שכתבת לא נשלחה ללקוח, כי: ${problems.join("; ")}. כתוב אותה מחדש בלי הבעיות האלה, או העבר לצוות. הטיוטה שנדחתה: ${written}`,
      },
    ];
  }
  return { kind: "failed", why: "too many calls" };
}
