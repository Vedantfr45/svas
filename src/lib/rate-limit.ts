import { RATE_LIMITS } from '@/lib/constants';

interface RateLimitEntry {
  timestamps: number[];
}

/** Result of a sliding-window rate-limit check. */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    entry.timestamps = entry.timestamps.filter((ts) => now - ts < RATE_LIMITS.defaultWindowMs);
    if (entry.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  }
}, RATE_LIMITS.cleanupIntervalMs);

/** Check and record a request against an in-memory rolling rate-limit window. */
export function checkRateLimit(
  identifier: string,
  maxRequests: number = 20,
  windowMs: number = RATE_LIMITS.defaultWindowMs
): RateLimitResult {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier) || { timestamps: [] };

  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldest));
    return { allowed: false, remaining: 0, resetMs };
  }

  entry.timestamps.push(now);
  rateLimitStore.set(identifier, entry);

  return {
    allowed: true,
    remaining: maxRequests - entry.timestamps.length,
    resetMs: windowMs,
  };
}

/** Extract the client IP address from standard proxy headers. */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}
