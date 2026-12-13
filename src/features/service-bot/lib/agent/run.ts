/**
 * One bot turn: the model reads the conversation, may call tools, and ends
 * with an answer, a handoff or a failure. A Messages API loop the server
 * owns: it runs each tool, adds the signup links itself, and checks the
 * answer (bot/answer-check.ts) before anything goes out. An answer that
 * fails the check is written once more with the problems named; failing
 * again passes the conversation to staff.
 *
 * Nothing about the request is logged: it holds what the customer wrote.
 */
import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { LandingBranchKey } from "@/lib/branches/landing-branches";
import { answerProblems, withLinks } from "../bot/answer-check";
import { botRequest, type BotModel } from "./request";
import { runTool, type BotContext } from "./tools";
import { parseToolCall } from "./tools-schema";

type Message = Anthropic.Beta.Messages.BetaMessageParam;
type Block = Anthropic.Beta.Messages.BetaContentBlock;

export type AgentOutcome =
  | { readonly kind: "answer"; readonly text: string }
  | { readonly kind: "handoff"; readonly reason: string; readonly summary: string; readonly branch: LandingBranchKey | null }
  | { readonly kind: "failed"; readonly why: string };

/** Model calls a turn may make: tools, then the answer, then one rewrite. */
const MAX_CALLS = 6;

export interface AgentInput {
  readonly client: Anthropic;
  readonly model: BotModel;
  readonly history: readonly Message[];
  readonly context: BotContext;
  /** No model call starts after this time (ms since the epoch). */
  readonly deadline: number;
}

/** The blocks after the last fallback switch: what the model that answered wrote. */
function servedBlocks(content: readonly Block[]): Block[] {
  return content.slice(content.findLastIndex((block) => block.type === "fallback") + 1);
}

function failureOf(error: unknown): string {
  if (error instanceof Anthropic.APIError) return `api ${error.status ?? "no status"} ${error.type ?? "no type"}`;
  return error instanceof Error ? error.name : typeof error;
}

const catalogPrices = (context: BotContext) =>
  [...context.catalog.catalogs.values()].flat().map((product) => product.price_ils);

export async function runAgent(input: AgentInput): Promise<AgentOutcome> {
  const { client, model, context } = input;
  let messages: Message[] = [...input.history];
  let links: string[] = [];
  let rewritten = false;

  for (let call = 0; call < MAX_CALLS; call++) {
    if (Date.now() > input.deadline) return { kind: "failed", why: "out of time" };
    let reply: Anthropic.Beta.Messages.BetaMessage;
    try {
      reply = await client.beta.messages.create(botRequest(model, messages));
    } catch (error) {
      return { kind: "failed", why: failureOf(error) };
    }
    if (reply.stop_reason === "refusal") return { kind: "failed", why: "refusal" };
    if (reply.stop_reason === "max_tokens") return { kind: "failed", why: "max_tokens" };

    const served = servedBlocks(reply.content);
    const uses = served.filter((block): block is Anthropic.Beta.Messages.BetaToolUseBlock => block.type === "tool_use");
    if (uses.length > 0) {
      const calls = uses.map((use) => ({ use, call: parseToolCall(use.name, use.input) }));
      const handoff = calls.find(({ call: parsed }) => parsed?.name === "hand_off")?.call;
      if (handoff?.name === "hand_off") return { kind: "handoff", ...handoff };

      const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
      for (const { use, call: parsed } of calls) {
        // hand_off is handled above; anything left that did not parse is refused.
        if (!parsed || parsed.name === "hand_off") {
          results.push({ type: "tool_result", tool_use_id: use.id, content: "קריאה לא תקינה", is_error: true });
          continue;
        }
        try {
          const result = await runTool(context, parsed);
          if (result.link) links = [...links, result.link];
          results.push({ type: "tool_result", tool_use_id: use.id, content: result.content, is_error: result.isError });
        } catch (error) {
          return { kind: "failed", why: `tool ${parsed.name}: ${error instanceof Error ? error.message : String(error)}` };
        }
      }
      // The whole reply goes back as it came, fallback blocks in place.
      messages = [...messages, { role: "assistant", content: reply.content }, { role: "user", content: results }];
      continue;
    }

    const written = served
      .filter((block): block is Anthropic.Beta.Messages.BetaTextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();
    const text = withLinks(written, links);
    const problems = answerProblems(text, catalogPrices(context));
    if (problems.length === 0) return { kind: "answer", text };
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
