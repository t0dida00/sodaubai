// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const call = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/keyword-click", { method: "POST", body: JSON.stringify(body) }));

afterEach(() => vi.unstubAllEnvs());

it("passes the click on to the backend, never failing the visitor", async () => {
  const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  // Mock: nothing to count
  expect((await call({ keyword: "Quận 3" })).status).toBe(204);
  expect(fetchMock).not.toHaveBeenCalled();

  vi.stubEnv("BACKEND_URL", "http://backend.test");
  expect((await call({ keyword: " Quận 3 " })).status).toBe(204);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("http://backend.test/api/v1/keyword-clicks");
  expect(JSON.parse(init.body as string)).toEqual({ keyword: "Quận 3" });

  vi.stubGlobal("fetch", vi.fn(async () => new Response("x", { status: 500 })));
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect((await call({ keyword: "Quận 3" })).status).toBe(204);
});
