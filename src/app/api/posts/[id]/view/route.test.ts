import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const view = (id: string, headers: Record<string, string> = {}) =>
  POST(new NextRequest(`http://localhost/api/posts/${id}/view`, { method: "POST", headers }), {
    params: Promise.resolve({ id }),
  });

describe("POST /api/posts/:id/view", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is a no-op on the mock data", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await view("p1")).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("counts the view on the backend, naming the visitor with the internal token", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    vi.stubEnv("INTERNAL_TOKEN", "t".repeat(40));
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await view("fb-1", { "x-forwarded-for": "203.0.113.9" })).status).toBe(204);
    expect(fetchMock).toHaveBeenCalledWith("http://backend:8080/api/v1/posts/fb-1/view", {
      method: "POST",
      headers: { "x-internal-token": "t".repeat(40), "x-client-ip": "203.0.113.9" },
    });
  });

  it("never fails the visitor", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 500 })));
    expect((await view("fb-1")).status).toBe(204);
  });
});
