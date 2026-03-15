/**
 * In-memory rate limiting store (Simple token bucket / tracking).
 * WARNING: This is for local/development use.
 * In a serverless production environment (Vercel), memory is not shared across lambda instances.
 * For production, you must use Vercel KV (Redis) or Upstash.
 */
interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const rateLimitStore = new Map<string, RateLimitRecord>();

const MAX_REQUESTS_PER_DAY = 10;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Checks if the given user is rate-limited.
 * Allows 10 validation requests per rolling 24-hour window.
 */
export async function checkRateLimit(userId: string): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  // --- Production Vercel KV Example (Uncomment and install @vercel/kv) ---
  // import { kv } from '@vercel/kv';
  // const key = `rate_limit:${userId}`;
  // const currentCount = await kv.incr(key);
  // if (currentCount === 1) await kv.expire(key, 86400);
  // if (currentCount > MAX_REQUESTS_PER_DAY) return { allowed: false, remaining: 0, resetAt: Date.now() + ONE_DAY_MS };
  // return { allowed: true, remaining: MAX_REQUESTS_PER_DAY - currentCount, resetAt: Date.now() + ONE_DAY_MS };
  // ------------------------------------------------------------------------

  const now = Date.now();
  let record = rateLimitStore.get(userId);

  if (!record || now > record.resetAt) {
    // Reset or initialize
    record = { count: 1, resetAt: now + ONE_DAY_MS };
  } else {
    record.count += 1;
  }

  rateLimitStore.set(userId, record);

  const allowed = record.count <= MAX_REQUESTS_PER_DAY;
  const remaining = Math.max(0, MAX_REQUESTS_PER_DAY - record.count);

  return { allowed, remaining, resetAt: record.resetAt };
}

/**
 * Basic content moderation dictionary.
 * Rejects validations containing explicitly offensive phrasing.
 */
const OFFENSIVE_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'kill yourself', 'hitler'];

export function checkContentModeration(text: string): { isSafe: boolean; reason?: string } {
  const normalized = text.toLowerCase();
  
  for (const word of OFFENSIVE_WORDS) {
    if (normalized.includes(word)) {
      return { isSafe: false, reason: 'Input contains inappropriate or offensive language.' };
    }
  }

  return { isSafe: true };
}
