/**
 * Environment variable validation
 *
 * Validates that all required environment variables are set.
 * Called at build time and on server startup.
 */

const requiredServerVars = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GROW_API_URL",
] as const;

const optionalServerVars = [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "CRON_SECRET",
  "GROW_PAGE_CODE",
  "GROW_PAGE_CODE_RECURRING",
  "GROW_WEBHOOK_SECRET",
  "GROW_PROCESS_TOKEN",
  "REMOVEBG_API_KEY",
  "WHATSAPP_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_FLOW_ID",
  "WHATSAPP_FLOW_PRIVATE_KEY",
  "WHATSAPP_WEBHOOK_VERIFY_TOKEN",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_WELCOME_TEMPLATE_NAME",
  "LEADS_WEBHOOK_API_KEY",
  "ARBOX_API_KEY",
  // Required by the renewal and agreement links; planTokenSecret() throws
  // at the point of use, so a missing value cannot fail open.
  "PLAN_RENEWAL_TOKEN_SECRET",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "MORNING_CLIENT_ID",
  "MORNING_CLIENT_SECRET",
  "MORNING_WEBHOOK_SECRET",
  "MORNING_ENV",
  "MORNING_DOCUMENT_TYPE",
  "PELECARD_TERMINAL",
  "PELECARD_USER",
  "PELECARD_PASSWORD",
  "PELECARD_API_URL",
  "ONLINE_PAYMENTS",
  "WHATSAPP_PLAN_CONFIRMED_TEMPLATE_NAME",
  "WHATSAPP_PLAN_REMINDER_TEMPLATE_NAME",
  "WHATSAPP_BOOKING_REMINDER_TEMPLATE_NAME",
  "WHATSAPP_PAYMENT_LINK_TEMPLATE_NAME",
  "WHATSAPP_PURCHASE_REQUEST_TEMPLATE_NAME",
  "WHATSAPP_JOIN_WELCOME_TEMPLATE_NAME",
  "WHATSAPP_WEEKLY_REPORT_TEMPLATE_NAME",
  "WHATSAPP_MISSED_YOU_TEMPLATE_NAME",
  "WHATSAPP_PLAYER_REPORT_TEMPLATE_NAME",
  "WHATSAPP_POST_WORKOUT_TEMPLATE_NAME",
  "WHATSAPP_STAFF_REPLY_TEMPLATE_NAME",
  // The weekly report writer. Without the key the write job logs and stops;
  // the model falls back to claude-opus-5-5 for any value it does not know.
  "ANTHROPIC_API_KEY",
  "WEEKLY_REPORT_MODEL",
  // The WhatsApp service bot: claude-sonnet-5-5 unless set to claude-haiku-5-5;
  // while the test list is set, the bot answers only those numbers.
  "SERVICE_BOT_MODEL",
  "WHATSAPP_BOT_TEST_PHONES",
  // Ads: the Meta pixel (dataset) of the public pages, off while unset, and
  // the token that also reports /join card purchases from the server.
  "NEXT_PUBLIC_META_PIXEL_ID",
  "META_CAPI_ACCESS_TOKEN",
  // Leads straight from Meta's forms: the Page token that reads them (off
  // while unset), and the token Meta sends when it checks the webhook's URL.
  "META_LEADS_PAGE_TOKEN",
  "META_LEADS_VERIFY_TOKEN",
  // How those leads progress, reported back to Meta: the dataset that takes
  // it and its token, off while either is unset.
  "META_LEADS_DATASET_ID",
  "META_LEADS_CAPI_TOKEN",
] as const;

/**
 * Validate that all required environment variables are set.
 * Throws an error listing all missing vars if any are missing.
 */
export function validateEnv(): void {
  const missing = requiredServerVars.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.map((v) => `  - ${v}`).join("\n")}\n\nSee .env.local.example for reference.`
    );
  }

  // The payment limiter fails closed without Redis, which would refuse every
  // card charge in production. Either naming convention counts.
  const hasRedis =
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
  if (process.env.VERCEL_ENV === "production" && !hasRedis) {
    throw new Error(
      "No Redis configured: set UPSTASH_REDIS_REST_URL/TOKEN or KV_REST_API_URL/TOKEN (Upstash integration).",
    );
  }

  // Warn about missing optional vars in development
  if (process.env.NODE_ENV === "development") {
    const missingOptional = optionalServerVars.filter(
      (key) => !process.env[key]
    );
    if (missingOptional.length > 0) {
      console.warn(
        `[env] Missing optional environment variables:\n${missingOptional.map((v) => `  - ${v}`).join("\n")}`
      );
    }
  }
}
