/**
 * Lightweight in-memory rate limiter for public API routes. Best-effort only:
 * serverless instances do not share memory. It still stops trivial repeat abuse.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

let nextCleanup = 0;

function cleanup(now: number): void {
  if (buckets.size < MAX_BUCKETS || now < nextCleanup) return;
  nextCleanup = now + 1000;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function getClientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  return `${scope}:${ip}`;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  cleanup(now);
  // At capacity, share a bucket per endpoint until expired entries are freed.
  if (buckets.size >= MAX_BUCKETS && !buckets.has(key)) {
    key = `overflow:${key.split(":", 1)[0]}:${windowMs}`;
  }
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
