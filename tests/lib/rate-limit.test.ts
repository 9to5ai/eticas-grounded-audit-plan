import { describe, expect, it } from "vitest";
import { rateLimit } from "@/lib/rate-limit.server";

describe("rateLimit", () => {
  it("allows up to capacity requests within the refill window", () => {
    const key = `test-${Math.random()}`;
    const out1 = rateLimit(key, { capacity: 3, refillPerHour: 0, now: 1000 });
    expect(out1.ok).toBe(true);
    const out2 = rateLimit(key, { capacity: 3, refillPerHour: 0, now: 1000 });
    expect(out2.ok).toBe(true);
    const out3 = rateLimit(key, { capacity: 3, refillPerHour: 0, now: 1000 });
    expect(out3.ok).toBe(true);
  });

  it("blocks requests beyond capacity and returns retryAfter", () => {
    const key = `test-${Math.random()}`;
    rateLimit(key, { capacity: 2, refillPerHour: 0, now: 1000 });
    rateLimit(key, { capacity: 2, refillPerHour: 0, now: 1000 });
    const blocked = rateLimit(key, { capacity: 2, refillPerHour: 0, now: 1000 });
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("refills tokens over time", () => {
    const key = `test-${Math.random()}`;
    rateLimit(key, { capacity: 1, refillPerHour: 3600, now: 0 });
    // One hour later, the bucket should be full again.
    const after = rateLimit(key, { capacity: 1, refillPerHour: 3600, now: 60 * 60 * 1000 });
    expect(after.ok).toBe(true);
  });

  it("isolates buckets per key", () => {
    const a = rateLimit("a", { capacity: 1, refillPerHour: 0, now: 0 });
    const b = rateLimit("b", { capacity: 1, refillPerHour: 0, now: 0 });
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
  });
});
