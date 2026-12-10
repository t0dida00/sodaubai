import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const press = JSON.stringify({ callback_query: { id: "1", data: "pub:p1" } });

const call = (secret: string) =>
  POST(new NextRequest(`http://localhost/api/telegram/${secret}`, { method: "POST", body: press }), {
    params: Promise.resolve({ secret }),
  });

describe("POST /api/telegram/[secret]", () => {
  beforeEach(() => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080");
    vi.stubEnv("INTERNAL_TOKEN", "secret-token");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("passes the press on to the backend and answers 204", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await call("hook-secret-1234567");

    expect(res.status).toBe(204);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://backend:8080/api/v1/telegram/hook-secret-1234567");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(press);
    // The internal token goes with it, like every other call to the backend
    expect((init.headers as Record<string, string>)["x-internal-token"]).toBe("secret-token");
  });

  it("gives Telegram the backend's 404 when the secret is wrong", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }));
    expect((await call("wrong-secret-000000")).status).toBe(404);
  });

  it("answers 502 when the backend cannot be reached, so Telegram sends the press again", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("connection refused");
    });
    expect((await call("hook-secret-1234567")).status).toBe(502);
  });

  it("is not there without a backend", async () => {
    vi.stubEnv("BACKEND_URL", "");
    expect((await call("hook-secret-1234567")).status).toBe(404);
  });
});
