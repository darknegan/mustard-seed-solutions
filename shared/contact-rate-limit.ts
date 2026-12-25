import type { RateLimitCheckResult, RateLimitStore, RateLimitWindow } from './auth-rate-limit.js';

export const CONTACT_RATE_LIMIT: RateLimitWindow = {
  windowMs: 15 * 60 * 1000,
  maxRequests: 8,
};

interface RateBucket {
  count: number;
  resetAtMs: number;
}

const PRUNE_INTERVAL_MS = 60 * 1000;
const MAX_BUCKET_KEYS = 10_000;

export function createPruningRateLimitStore(): RateLimitStore {
  const buckets = new Map<string, RateBucket>();
  let lastPruneMs = 0;

  function pruneExpired(nowMs: number): void {
    if (nowMs - lastPruneMs < PRUNE_INTERVAL_MS && buckets.size <= MAX_BUCKET_KEYS) {
      return;
    }
    lastPruneMs = nowMs;
    for (const [key, bucket] of buckets) {
      if (nowMs >= bucket.resetAtMs) {
        buckets.delete(key);
      }
    }
    while (buckets.size > MAX_BUCKET_KEYS) {
      const first = buckets.keys().next().value;
      if (first === undefined) {
        break;
      }
      buckets.delete(first);
    }
  }

  return {
    check(key: string, limit: RateLimitWindow, nowMs = Date.now()): RateLimitCheckResult {
      pruneExpired(nowMs);
      const existing = buckets.get(key);
      if (!existing || nowMs >= existing.resetAtMs) {
        buckets.set(key, { count: 1, resetAtMs: nowMs + limit.windowMs });
        return { allowed: true, retryAfterSeconds: 0 };
      }

      if (existing.count >= limit.maxRequests) {
        const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
        return { allowed: false, retryAfterSeconds };
      }

      existing.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    },
    clear(): void {
      buckets.clear();
      lastPruneMs = 0;
    },
  };
}

export const contactRateLimitStore = createPruningRateLimitStore();

export function contactRateLimitKey(ip: string): string {
  return `contact:${ip}`;
}

export function checkContactRateLimit(
  ip: string,
  store: RateLimitStore = contactRateLimitStore,
): RateLimitCheckResult {
  return store.check(contactRateLimitKey(ip), CONTACT_RATE_LIMIT);
}