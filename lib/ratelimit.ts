import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { LIMITS } from "./limits";

export type LimitResult = { ok: true } | { ok: false; code: "rate_minute" | "rate_day"; retryAfter: number };

type Limiter = { limit: (key: string) => Promise<{ success: boolean; reset: number }> };

/**
 * Per-IP limits: 10 messages a minute and 50 a day (sliding windows).
 *
 * In production they live in Upstash Redis so every serverless instance shares one
 * count. Without Upstash credentials (local dev, tests) an in-memory fallback is used,
 * which only counts per instance: fine for development, not a real limit in production.
 */
function redisFromEnv(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  return url && token ? new Redis({ url, token }) : null;
}

function memoryLimiter(max: number, windowMs: number): Limiter {
  const hits = new Map<string, number[]>();
  return {
    async limit(key) {
      const now = Date.now();
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      const success = recent.length < max;
      if (success) recent.push(now);
      hits.set(key, recent);
      if (hits.size > 10_000) hits.clear(); // never grow without bound
      return { success, reset: (recent[0] ?? now) + windowMs };
    },
  };
}

function build(): { minute: Limiter; day: Limiter; shared: boolean } {
  const redis = redisFromEnv();
  if (!redis) {
    return {
      minute: memoryLimiter(LIMITS.perMinute, 60_000),
      day: memoryLimiter(LIMITS.perDay, 86_400_000),
      shared: false,
    };
  }
  return {
    minute: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(LIMITS.perMinute, "1 m"), prefix: "ask-david:m" }),
    day: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(LIMITS.perDay, "1 d"), prefix: "ask-david:d" }),
    shared: true,
  };
}

let limiters: ReturnType<typeof build> | undefined;

export function usingSharedLimits(): boolean {
  limiters ??= build();
  return limiters.shared;
}

export async function checkRateLimit(key: string): Promise<LimitResult> {
  limiters ??= build();
  // Minute first, so a burst that is rejected anyway doesn't use up the daily allowance.
  for (const [code, limiter] of [["rate_minute", limiters.minute], ["rate_day", limiters.day]] as const) {
    const { success, reset } = await limiter.limit(key);
    if (!success) return { ok: false, code, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
  }
  return { ok: true };
}

/** For tests only. */
export function resetLimitersForTests() {
  limiters = undefined;
}
