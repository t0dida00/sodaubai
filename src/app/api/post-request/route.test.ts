// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const body = { url: "https://www.facebook.com/groups/a/posts/1", note: "Vụ này", name: "", email: "an@example.com" };
const call = (b: unknown = body) =>
  POST(new NextRequest("http://localhost/api/post-request", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json" } }));

describe("POST /api/post-request", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("on the mock, there is nowhere to store it", async () => {
    const res = await call();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/Chưa gửi được đề xuất/);
  });

  it("passes the suggestion on to the backend and answers 201 when stored", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    const fetchMock = vi.fn(async () => Response.json({ id: 7 }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await call({ ...body, extra: "ignored", name: 42 });
    expect(res.status).toBe(201);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://backend.test/api/v1/post-requests");
    expect(JSON.parse(init.body as string)).toEqual({ ...body, website: "" }); // only the form's fields, as strings
  });

  it("passes the backend's refusal on with its message; anything else is a 502", async () => {
    vi.stubEnv("BACKEND_URL", "http://backend.test");
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Email không hợp lệ" }, { status: 422 })));
    let res = await call();
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe("Email không hợp lệ");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("boom", { status: 500 })));
    res = await call();
    expect(res.status).toBe(502);
  });
});
