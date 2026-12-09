import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/search-log", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/search-log", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is a no-op on the mock data", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await post({ q: "lừa đảo" })).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards only the keyword to the backend", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await post({ q: "  lừa đảo ", extra: "x" })).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledWith("http://backend:8080/api/v1/search-log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: "lừa đảo" }),
    });
  });

  it("names the visitor and sends the internal token when one is set", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    vi.stubEnv("INTERNAL_TOKEN", "t".repeat(40));
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const req = new NextRequest("http://localhost/api/search-log", {
      method: "POST",
      body: JSON.stringify({ q: "lừa đảo" }),
      headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9" },
    });
    expect((await POST(req)).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledWith("http://backend:8080/api/v1/search-log", {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-token": "t".repeat(40), "x-client-ip": "203.0.113.9" },
      body: JSON.stringify({ q: "lừa đảo" }),
    });
  });

  it("ignores too short or invalid keywords and never fails the visitor", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn(async () => new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await post({ q: "a" })).status).toBe(204);
    expect((await post({ q: 42 })).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await post({ q: "spa" })).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
