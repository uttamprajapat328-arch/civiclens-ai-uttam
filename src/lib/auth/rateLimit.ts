import type { NextRequest } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
const cooldowns = new Map<string, number>();

// Periodic cleanup to keep memory bounded across long-running Node processes.
function pruneBucket(key: string, windowMs: number, now: number): number[] {
  const entry = buckets.get(key);
  if (!entry) return [];
  const cutoff = now - windowMs;
  const fresh = entry.timestamps.filter((ts) => ts > cutoff);
  if (fresh.length === 0) {
    buckets.delete(key);
  } else {
    entry.timestamps = fresh;
  }
  return fresh;
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * In-memory sliding-window rate limiter + optional resend cooldown.
 * Note: For multi-instance production deployments, replace with Redis/Upstash.
 */
export function checkRateLimit(options: {
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const timestamps = pruneBucket(options.key, options.windowMs, now);

  if (timestamps.length >= options.limit) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + options.windowMs - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  buckets.set(options.key, { timestamps });
  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkCooldown(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const until = cooldowns.get(key) ?? 0;
  if (until > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((until - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function setCooldown(key: string, cooldownMs: number): void {
  cooldowns.set(key, Date.now() + cooldownMs);
}
