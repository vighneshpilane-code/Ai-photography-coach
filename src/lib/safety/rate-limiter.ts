import { RATE_LIMIT_CONFIG } from "@/lib/constants";

interface WindowEntry {
  timestamps: number[];
}

/**
 * Stateless-friendly in-memory sliding-window rate limiter per client IP.
 */
export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, WindowEntry>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(
    maxRequests: number = Number(process.env.RATE_LIMIT_MAX_RPM) || RATE_LIMIT_CONFIG.defaultMaxRpm,
    windowMs: number = RATE_LIMIT_CONFIG.windowMs,
  ) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  public check(
    key: string,
    now: number = Date.now(),
  ): {
    allowed: boolean;
    remaining: number;
    retryAfterSec: number;
  } {
    const cutoff = now - this.windowMs;
    const entry = this.store.get(key) ?? { timestamps: [] };
    const recent = entry.timestamps.filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.store.set(key, { timestamps: recent });
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    recent.push(now);
    this.store.set(key, { timestamps: recent });

    // Opportunistic pruning if map grows large
    if (this.store.size > 1000) {
      for (const [k, v] of this.store.entries()) {
        if (v.timestamps.every((ts) => ts <= cutoff)) {
          this.store.delete(k);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSec: 0,
    };
  }

  public reset(): void {
    this.store.clear();
  }
}

export const apiRateLimiter = new SlidingWindowRateLimiter();
