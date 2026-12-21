/**
 * The service bot's request: model, instructions, tools and history. Pure but
 * for reading SERVICE_BOT_MODEL.
 *
 * The instructions and tools are cached, and so is the conversation so far,
 * for the next call of the same turn. Thinking is left adaptive and the
 * effort low: a short chat answer. These
 * models refuse a forced tool choice, so the tools are `auto` and strict.
 * Sonnet declines through server-side fallbacks to its default fallback;
 * Haiku has none, so its request goes without them.
 */
import type Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_BETA } from "@/features/weekly-reports/lib/writer/direct";
import { BOT_INSTRUCTIONS } from "./instructions";
import { BOT_TOOLS } from "./tools-schema";

const BOT_MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5"] as const;

export type BotModel = (typeof BOT_MODELS)[number];

const DEFAULT_BOT_MODEL: BotModel = "claude-sonnet-5-5";

/** Room for the thinking and a short answer or a tool call. */
const MAX_TOKENS = 4096;

/** SERVICE_BOT_MODEL when it names one of BOT_MODELS, else Sonnet 5.5. */
export function botModel(): BotModel {
  const named = process.env.SERVICE_BOT_MODEL?.trim() ?? "";
  return BOT_MODELS.find((model) => model === named) ?? DEFAULT_BOT_MODEL;
}

/** contactNote: who writes from the number (identify.ts), after the cached instructions. */
export function botRequest(
  model: BotModel,
  messages: readonly Anthropic.Beta.Messages.BetaMessageParam[],
  contactNote: string,
): Anthropic.Beta.Messages.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: MAX_TOKENS,
    system: [
      { type: "text", text: BOT_INSTRUCTIONS, cache_control: { type: "ephemeral" } },
      { type: "text", text: contactNote },
    ],
    tools: BOT_TOOLS,
    tool_choice: { type: "auto" },
    output_config: { effort: "low" },
    messages: [...messages],
    // Beside the instructions' breakpoint: each call of a turn's tool loop reads the one before from the cache.
    cache_control: { type: "ephemeral" },
    ...(model === "claude-sonnet-5-5" ? { betas: [FALLBACK_BETA], fallbacks: "default" as const } : {}),
  };
}
