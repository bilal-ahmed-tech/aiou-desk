import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULES, bucketFor, firstIp, tooManyMessage, waitText } from "@/lib/rate-limit-core";

describe("rules", () => {
  it("stay inside what the database accepts", () => {
    for (const [name, r] of Object.entries(RULES)) {
      expect(r.limit, name).toBeGreaterThanOrEqual(1);
      expect(r.limit, name).toBeLessThanOrEqual(10000);
      expect(r.windowSeconds, name).toBeGreaterThanOrEqual(1);
      expect(r.windowSeconds, name).toBeLessThanOrEqual(86400);
    }
  });
  it("keep guessing tighter than everyday use", () => {
    expect(RULES.loginPair.limit).toBeLessThan(RULES.loginIp.limit);
    expect(RULES.passwordChange.limit).toBeLessThan(RULES.upload.limit);
  });
});

describe("bucketFor", () => {
  it("is stable and does not contain the identity", () => {
    const a = bucketFor("loginPair", "Owner@Example.com|203.0.113.7");
    expect(a).toBe(bucketFor("loginPair", "  owner@example.com|203.0.113.7 "));
    expect(a).not.toContain("example");
    expect(a).not.toContain("203.0.113.7");
    expect(a.length).toBeLessThanOrEqual(200);
  });
  it("differs by rule and by identity", () => {
    expect(bucketFor("loginIp", "1.2.3.4")).not.toBe(bucketFor("recoverIp", "1.2.3.4"));
    expect(bucketFor("loginIp", "1.2.3.4")).not.toBe(bucketFor("loginIp", "1.2.3.5"));
  });
});

describe("firstIp", () => {
  it("prefers x-real-ip, then the first forwarded address", () => {
    expect(firstIp("203.0.113.7", "10.0.0.1")).toBe("203.0.113.7");
    expect(firstIp(null, "198.51.100.2, 10.0.0.1, 10.0.0.2")).toBe("198.51.100.2");
    expect(firstIp("", " 198.51.100.2 ")).toBe("198.51.100.2");
  });
  it("falls back to unknown for nothing or something absurd", () => {
    expect(firstIp(null, null)).toBe("unknown");
    expect(firstIp("", "")).toBe("unknown");
    expect(firstIp("x".repeat(65), null)).toBe("unknown");
  });
});

describe("wording", () => {
  it("counts seconds and minutes in plain words", () => {
    expect(waitText(1)).toBe("1 second");
    expect(waitText(30)).toBe("30 seconds");
    expect(waitText(60)).toBe("1 minute");
    expect(waitText(61)).toBe("2 minutes");
    expect(waitText(600)).toBe("10 minutes");
    expect(waitText(0)).toBe("1 second");
  });
  it("makes a sentence", () => {
    expect(tooManyMessage(300)).toBe("Too many tries. Please wait 5 minutes and try again.");
  });
});

// The part that talks to the database, with the database replaced.
const rpc = vi.fn();
let admin: { rpc: typeof rpc } | null = { rpc };
let enabled = true;
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "203.0.113.7" }) }));
vi.mock("@/lib/supabase/auth-admin", () => ({ createAuthAdminClient: () => admin }));
vi.mock("@/lib/env", () => ({ rateLimitEnabled: () => enabled }));

describe("checkLimit", () => {
  beforeEach(() => {
    rpc.mockReset();
    admin = { rpc };
    enabled = true;
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("allows a try the database allows, and sends a hashed bucket", async () => {
    const { checkLimit } = await import("@/lib/rate-limit");
    rpc.mockResolvedValue({ data: [{ allowed: true, remaining: 4, retry_after: 0 }], error: null });
    expect(await checkLimit("passwordChange", "user-1")).toEqual({ ok: true });
    const args = rpc.mock.calls[0] as [string, unknown];
    expect(args[0]).toBe("hit_rate_limit");
    expect(args[1]).toEqual({ p_bucket: bucketFor("passwordChange", "user-1"), p_limit: 5, p_window_seconds: 600 });
  });

  it("blocks with the wait the database reports", async () => {
    const { checkLimit, limitError } = await import("@/lib/rate-limit");
    rpc.mockResolvedValue({ data: [{ allowed: false, remaining: 0, retry_after: 125 }], error: null });
    expect(await checkLimit("loginIp", "203.0.113.7")).toEqual({ ok: false, retryAfter: 125 });
    expect(await limitError("loginIp", "203.0.113.7")).toBe("Too many tries. Please wait 3 minutes and try again.");
  });

  it("lets the try through when the limiter is off, has no key, or cannot reach the database", async () => {
    const { checkLimit } = await import("@/lib/rate-limit");
    enabled = false;
    expect(await checkLimit("loginIp", "x")).toEqual({ ok: true });
    expect(rpc).not.toHaveBeenCalled();
    enabled = true;
    admin = null;
    expect(await checkLimit("loginIp", "x")).toEqual({ ok: true });
    admin = { rpc };
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await checkLimit("loginIp", "x")).toEqual({ ok: true });
    rpc.mockResolvedValue({ data: [], error: null });
    expect(await checkLimit("loginIp", "x")).toEqual({ ok: true });
  });

  it("reads the visitor address from the request", async () => {
    const { clientIp } = await import("@/lib/rate-limit");
    expect(await clientIp()).toBe("203.0.113.7");
  });
});
