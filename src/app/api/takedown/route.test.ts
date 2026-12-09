// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const body = { postId: "p1", name: "A", contact: "a@example.com", relation: "named", reason: "Thông tin sai sự thật" };
const call = (b: unknown = body) =>
  POST(new NextRequest("http://localhost/api/takedown", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json" } }));

describe("POST /api/takedown", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("on the mock, says to send an email instead", async () => {
    const res = await call();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/gửi email tới/);
  });

  it("passes the request on to the backend and answers 201 when stored", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    const fetchMock = vi.fn(async () => Response.json({ id: 7 }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await call({ ...body, extra: "ignored" });
    expect(res.status).toBe(201);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://backend.test/api/v1/takedown-requests");
    expect(JSON.parse(init.body as string)).toEqual(body);
  });

  it("passes the backend's refusal on with its message; anything else is a 502", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Vui lòng nhập họ tên" }, { status: 422 })));
    let res = await call();
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe("Vui lòng nhập họ tên");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("boom", { status: 500 })));
    res = await call();
    expect(res.status).toBe(502);
  });
});
