import { describe, expect, it } from "vitest";
import { checkRateLimit, resetLimitersForTests } from "./ratelimit";
import { clientIp, contentSecurityPolicy, hashIp } from "./security";

describe("contentSecurityPolicy", () => {
  it("is strict in production and only lets the portfolio frame the page", () => {
    const csp = contentSecurityPolicy("abc", false);
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'self' https://davidsongeorgethomas.com https://www.davidsongeorgethomas.com");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("unsafe-inline");
  });
});

describe("client IP and hashing", () => {
  it("takes the first forwarded address and never returns the raw IP from hashIp", async () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(new Headers())).toBe("unknown");
    const h = await hashIp("203.0.113.7");
    expect(h).toMatch(/^[0-9a-f]{32}$/);
    expect(h).not.toContain("203");
  });
});

describe("rate limit (in-memory fallback)", () => {
  it("allows 10 a minute, then refuses with a retry time", async () => {
    resetLimitersForTests();
    for (let i = 0; i < 10; i++) expect((await checkRateLimit("visitor-a")).ok).toBe(true);
    const blocked = await checkRateLimit("visitor-a");
    expect(blocked).toMatchObject({ ok: false, code: "rate_minute" });
    expect((await checkRateLimit("visitor-b")).ok).toBe(true); // other visitors unaffected
  });
});
