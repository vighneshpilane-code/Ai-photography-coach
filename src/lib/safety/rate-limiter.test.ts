import { describe, expect, it } from "vitest";
import { SlidingWindowRateLimiter } from "./rate-limiter";

describe("SlidingWindowRateLimiter", () => {
  it("allows requests within window and blocks above threshold", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    expect(limiter.check("1.2.3.4", 1000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 2000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 3000).allowed).toBe(true);

    const blocked = limiter.check("1.2.3.4", 4000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // After window slides past 61s, requests are allowed again
    expect(limiter.check("1.2.3.4", 65_000).allowed).toBe(true);
    limiter.reset();
    expect(limiter.check("1.2.3.4", 65_000).remaining).toBe(2);

    // Trigger pruning when store grows past 1000 keys
    for (let i = 0; i < 1005; i++) {
      limiter.check(`10.0.${Math.floor(i / 255)}.${i % 255}`, 1000);
    }
    expect(limiter.check("9.9.9.9", 70_000).allowed).toBe(true);
  });
});
