/**
 * In-memory token-bucket rate limiter. Sufficient for an MVP on Vercel; the
 * module-level Map is per Lambda/Edge-instance and resets between cold starts.
 *
 * For multi-region production traffic, swap the backing store for Vercel KV or
 * Upstash Redis without changing the call interface.
 */

type Bucket = {
  tokens: number;
  lastRefill: number;
};

const DEFAULT_CAPACITY = 5;
const DEFAULT_REFILL_PER_HOUR = 20; // 5 per 15 min ≈ 20 per hour

const buckets = new Map<string, Bucket>();

// Periodic cleanup so the Map doesn't grow unbounded.
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;
let lastCleanup = Date.now();
function maybeCleanup(now: number) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;
  for (const [key, bucket] of buckets.entries()) {
    // Drop buckets that have refilled to full capacity (idle for an hour).
    if (now - bucket.lastRefill > 60 * 60 * 1000 && bucket.tokens >= DEFAULT_CAPACITY) {
      buckets.delete(key);
    }
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  opts: { capacity?: number; refillPerHour?: number; now?: number } = {},
): RateLimitResult {
  const capacity = opts.capacity ?? DEFAULT_CAPACITY;
  const refillPerHour = opts.refillPerHour ?? DEFAULT_REFILL_PER_HOUR;
  const now = opts.now ?? Date.now();
  maybeCleanup(now);

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { tokens: capacity, lastRefill: now };
    buckets.set(key, bucket);
  }

  // Refill: refillPerHour tokens spread linearly across an hour.
  const elapsedMs = now - bucket.lastRefill;
  const refillRatePerMs = refillPerHour / (60 * 60 * 1000);
  const refilled = elapsedMs * refillRatePerMs;
  bucket.tokens = Math.min(capacity, bucket.tokens + refilled);
  bucket.lastRefill = now;

  if (bucket.tokens < 1) {
    const secondsUntilOneToken = Math.ceil((1 - bucket.tokens) / refillRatePerMs / 1000);
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, secondsUntilOneToken),
    };
  }

  bucket.tokens -= 1;
  return {
    ok: true,
    remaining: Math.floor(bucket.tokens),
    retryAfterSeconds: 0,
  };
}

/**
 * Best-effort client IP extraction. Vercel populates `x-forwarded-for` with
 * a comma-separated chain; we use the leftmost entry (the original client).
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real;
  // SSR / local fallback — bucket everyone into a single key to avoid bypass.
  return "unknown";
}
