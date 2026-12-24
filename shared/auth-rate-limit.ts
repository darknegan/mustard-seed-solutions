export interface RateLimitWindow {
  readonly windowMs: number;
  readonly maxRequests: number;
}

export const AUTH_RATE_LIMIT_FORGOT_PASSWORD: RateLimitWindow = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 10,
};

export const AUTH_RATE_LIMIT_RESET_PASSWORD: RateLimitWindow = {
  windowMs: 60 * 60 * 1000,
  maxRequests: 20,
};

export const AUTH_RATE_LIMIT_LOGIN: RateLimitWindow = {
  windowMs: 15 * 60 * 1000,
  maxRequests: 30,
};

interface RateBucket {
  count: number;
  resetAtMs: number;
}

export interface RateLimitCheckResult {
  readonly allowed: boolean;
  readonly retryAfterSeconds: number;
}

export interface RateLimitStore {
  check(key: string, limit: RateLimitWindow, nowMs?: number): RateLimitCheckResult;
  clear(): void;
}

export function createRateLimitStore(): RateLimitStore {
  const buckets = new Map<string, RateBucket>();

  return {
    check(key: string, limit: RateLimitWindow, nowMs = Date.now()): RateLimitCheckResult {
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
    },
  };
}

/** Shared in-memory limiter for Worker and Express auth routes (per isolate / Node process). */
export const authRateLimitStore = createRateLimitStore();

export function clientIpFromRequest(request: Request): string {
  const cf = request.headers.get('CF-Connecting-IP')?.trim();
  if (cf) {
    return cf;
  }
  const forwarded = request.headers.get('X-Forwarded-For')?.trim();
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  return 'unknown';
}

export function clientIpFromExpress(req: { ip?: string; headers: Record<string, unknown> }): string {
  const forwardedRaw = req.headers['x-forwarded-for'];
  if (typeof forwardedRaw === 'string' && forwardedRaw.trim()) {
    const first = forwardedRaw.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  if (typeof req.ip === 'string' && req.ip.length > 0) {
    return req.ip;
  }
  return 'unknown';
}

export const AUTH_RATE_LIMIT_ERROR_MESSAGE = 'Too many requests. Try again later.';

export type AuthRateLimitScope = 'login' | 'forgot' | 'reset';

export function authRateLimitKey(scope: AuthRateLimitScope, ip: string): string {
  return `${scope}:${ip}`;
}

export function limitForAuthScope(scope: AuthRateLimitScope): RateLimitWindow {
  if (scope === 'login') {
    return AUTH_RATE_LIMIT_LOGIN;
  }
  if (scope === 'forgot') {
    return AUTH_RATE_LIMIT_FORGOT_PASSWORD;
  }
  return AUTH_RATE_LIMIT_RESET_PASSWORD;
}

export function checkAuthRouteRateLimit(
  scope: AuthRateLimitScope,
  ip: string,
  store: RateLimitStore = authRateLimitStore,
): RateLimitCheckResult {
  return store.check(authRateLimitKey(scope, ip), limitForAuthScope(scope));
}