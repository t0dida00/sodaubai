// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { backendHeaders, clientIp } from "./backend";

// "use cache" and cacheLife only work inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const TOKEN = "t".repeat(40);

describe("clientIp", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("takes the last X-Forwarded-For entry: the one the closest proxy added", () => {
    // A visitor can send their own X-Forwarded-For; the proxy appends the real address after it.
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-forwarded-for": "2001:db8::1" }))).toBe("2001:db8::1");
  });

  it("reads the header named by CLIENT_IP_HEADER instead", () => {
    vi.stubEnv("CLIENT_IP_HEADER", "cf-connecting-ip");
    const headers = new Headers({ "cf-connecting-ip": "198.51.100.7", "x-forwarded-for": "10.0.0.1" });
    expect(clientIp(headers)).toBe("198.51.100.7");
  });

  it("is undefined when unknown or not an address", () => {
    expect(clientIp(new Headers())).toBeUndefined();
    expect(clientIp(new Headers({ "x-forwarded-for": "<script>" }))).toBeUndefined();
  });
});

describe("backendHeaders", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("adds nothing without INTERNAL_TOKEN", () => {
    expect(backendHeaders("203.0.113.9", { accept: "application/json" })).toEqual({ accept: "application/json" });
  });

  it("sends the token, and the visitor when there is one", () => {
    vi.stubEnv("INTERNAL_TOKEN", TOKEN);
    expect(backendHeaders("203.0.113.9")).toEqual({ "x-internal-token": TOKEN, "x-client-ip": "203.0.113.9" });
    expect(backendHeaders(undefined, { range: "bytes=0-" })).toEqual({ range: "bytes=0-", "x-internal-token": TOKEN });
  });
});
