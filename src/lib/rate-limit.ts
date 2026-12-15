/**
 * Rate Limiting Utility
 *
 * Provides distributed rate limiting using Upstash Redis.
 * Designed for serverless/edge environments.
 *
 * Configuration via environment variables:
 * - UPSTASH_REDIS_REST_URL
 * - UPSTASH_REDIS_REST_TOKEN
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Rate limit check result
 */
export interface RateLimitResult {
  /** Whether the request should be blocked */
  rateLimited: boolean;
  /** Maximum requests allowed in the window */
  limit: number;
  /** Remaining requests in the current window */
  remaining: number;
  /** Promise that resolves when analytics are recorded (use with waitUntil) */
  pending: Promise<unknown>;
}

/**
 * Create Redis client from environment variables.
 * Uses Redis.fromEnv() which reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
 */
export function createRedisClient(): Redis | null {
  try {
    return Redis.fromEnv();
  } catch {
    console.error("[rate-limit] Failed to create Redis client. Rate limiting disabled.");
    return null;
  }
}

const redis = createRedisClient();

/**
 * Payment rate limiter: 10 requests per hour
 * Used for sensitive operations like payment processing
 */
const paymentLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      prefix: "goe:payment",
      analytics: true,
    })
  : null;

/**
 * Pelecard payment pages opened per order: 5 per 24 hours, keyed by order
 * id. A reload within a few minutes reuses the open page and does not count
 * (src/lib/payments/page-cache.ts); a decline opens a new one. Without this,
 * one order could be used to test stolen cards from rotating IPs. Fails
 * closed like the payment limiter.
 */
const paymentOrderLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "24 h"),
      prefix: "goe:payment-order",
      analytics: true,
    })
  : null;

/**
 * Pelecard payment page results: 60 per hour per IP, for the return route
 * and the server-side callback. Each one makes our server ask Pelecard about
 * a transaction, so a flood must not turn us into a hammer on their API.
 * Nothing is trusted without that check, so it fails open.
 */
const paymentFeedbackLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, "1 h"),
      prefix: "goe:payment-feedback",
      analytics: true,
    })
  : null;

/**
 * Checkout rate limiter: 5 order creations per 10 minutes per key.
 * Keyed by IP and again by login phone; no money moves, so it fails open.
 */
const checkoutLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "10 m"),
      prefix: "goe:checkout",
      analytics: true,
    })
  : null;

/**
 * Booking rate limiter: 20 bookings or cancels per 10 minutes per user.
 * A seat is not money, so it fails open.
 */
const bookingLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "10 m"),
      prefix: "goe:booking",
      analytics: true,
    })
  : null;

/**
 * A trainee asking a parent to buy a Plan: 3 WhatsApp messages per day per
 * trainee, so a child cannot flood the parent. Fails closed: the parent's
 * phone is what it protects.
 */
const purchaseRequestLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "24 h"),
      prefix: "goe:purchase-request",
      analytics: true,
    })
  : null;

/**
 * Manual Arbox sync: one run per 5 minutes for the whole staff (one key).
 * A run reads ~500 Arbox clients; staff pressing it repeatedly must not
 * hammer Arbox. It fails open: the sync is idempotent.
 */
const arboxSyncLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(1, "5 m"),
      prefix: "goe:arbox-sync",
      analytics: true,
    })
  : null;

/**
 * "כתוב מחדש" in the weekly report queue: 20 rewrites per hour per staff
 * member. A rewrite costs a little API credit, not money or a message, so it
 * fails open like the general limiter.
 */
const weeklyRewriteLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 h"),
      prefix: "goe:weekly-rewrite",
      analytics: true,
    })
  : null;

/**
 * Staff replies from the WhatsApp chat screen: 60 messages per hour per staff
 * member, so a double click or a script cannot flood customers from the
 * system's number. Staff only, so it fails open like the general limiter.
 */
const staffWhatsAppLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, "1 h"),
      prefix: "goe:staff-whatsapp",
      analytics: true,
    })
  : null;

/**
 * Customer messages the WhatsApp service bot answers: 30 per hour per phone,
 * so one number cannot run up model costs; past it the conversation goes to
 * staff. Fails open: a Redis outage must not silence the bot.
 */
const serviceBotLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(30, "1 h"),
      prefix: "goe:service-bot",
      analytics: true,
    })
  : null;

/**
 * General rate limiter: 100 requests per minute
 * Used for standard API endpoints
 */
const generalLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(100, "1 m"),
      prefix: "goe:general",
      analytics: true,
    })
  : null;

/**
 * Check rate limit for an identifier.
 *
 * Security behavior:
 * - Payment operations: FAIL CLOSED (block if Redis unavailable) - security over availability
 * - General operations: FAIL OPEN (allow if Redis unavailable) - availability over security
 *
 * @param identifier - User ID or IP-based identifier
 * @param type - Type of rate limit to check ('payment' for sensitive ops, 'general' for standard)
 * @returns Rate limit result with remaining quota and pending analytics promise
 *
 * @example
 * ```ts
 * const result = await checkRateLimit(userId, 'payment');
 * if (result.rateLimited) {
 *   return new Response('Too many requests', { status: 429 });
 * }
 * // Use waitUntil to record analytics without blocking response
 * waitUntil(result.pending);
 * ```
 */
const LIMITERS = {
  payment: paymentLimiter,
  payment_order: paymentOrderLimiter,
  payment_feedback: paymentFeedbackLimiter,
  checkout: checkoutLimiter,
  booking: bookingLimiter,
  purchase_request: purchaseRequestLimiter,
  arbox_sync: arboxSyncLimiter,
  weekly_rewrite: weeklyRewriteLimiter,
  staff_whatsapp: staffWhatsAppLimiter,
  service_bot: serviceBotLimiter,
  general: generalLimiter,
} as const;

export async function checkRateLimit(
  identifier: string,
  type: keyof typeof LIMITERS
): Promise<RateLimitResult> {
  const limiter = LIMITERS[type];
  const isSensitiveOperation = type === "payment" || type === "payment_order" || type === "purchase_request";

  // If Redis is unavailable:
  // - For sensitive operations (payments): FAIL CLOSED - block the request
  // - For general operations: FAIL OPEN - allow the request
  if (!limiter) {
    if (isSensitiveOperation) {
      console.error("[rate-limit] Rate limiter unavailable for sensitive operation, blocking request");
      return {
        rateLimited: true, // FAIL CLOSED for security
        limit: 0,
        remaining: 0,
        pending: Promise.resolve(),
      };
    }
    console.warn("[rate-limit] Rate limiter unavailable, allowing general request");
    return {
      rateLimited: false,
      limit: 100,
      remaining: 100,
      pending: Promise.resolve(),
    };
  }

  try {
    const result = await limiter.limit(identifier);

    return {
      rateLimited: !result.success,
      limit: result.limit,
      remaining: result.remaining,
      pending: result.pending,
    };
  } catch (error) {
    // On Redis errors, apply same fail strategy
    console.error("[rate-limit] Rate limit check failed:", error);
    if (isSensitiveOperation) {
      console.error("[rate-limit] Blocking sensitive operation due to Redis error");
      return {
        rateLimited: true, // FAIL CLOSED for security
        limit: 0,
        remaining: 0,
        pending: Promise.resolve(),
      };
    }
    return {
      rateLimited: false,
      limit: 100,
      remaining: 100,
      pending: Promise.resolve(),
    };
  }
}

/**
 * Check if a user role should be exempt from rate limiting.
 * Admin users bypass all rate limits.
 *
 * @param role - User role from the session/database
 * @returns true if the user should bypass rate limits
 *
 * @example
 * ```ts
 * if (!isAdminExempt(user.role)) {
 *   const result = await checkRateLimit(user.id, 'payment');
 *   if (result.rateLimited) return new Response('Too many requests', { status: 429 });
 * }
 * ```
 */
export function isAdminExempt(role: string | null | undefined): boolean {
  return role === "admin";
}

/**
 * Get a consistent identifier for rate limiting.
 * Uses user ID for authenticated users, IP-prefixed string for anonymous.
 *
 * @param userId - User ID if authenticated, null/undefined otherwise
 * @param ip - IP address from request headers
 * @returns Identifier string for rate limiting
 *
 * @example
 * ```ts
 * const ip = request.headers.get('x-forwarded-for') || 'unknown';
 * const identifier = getRateLimitIdentifier(user?.id, ip);
 * const result = await checkRateLimit(identifier, 'general');
 * ```
 */
export function getRateLimitIdentifier(
  userId: string | null | undefined,
  ip: string
): string {
  return userId || `ip:${ip}`;
}
