// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: "tok" as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/cache", () => ({ io: async () => {} }));

import { GET } from "./route";

const fetchMock = vi.fn();
beforeEach(() => {
  cookie.value = "tok";
  vi.stubEnv("BACKEND_URL", "http://backend:8080");
  vi.stubEnv("INTERNAL_TOKEN", "");
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const csvFile = () =>
  new Response("﻿started_at,status\r\n", {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": "attachment; filename=crawl-log-2026-12-09.csv", "x-other": "1" },
  });

describe("GET /admin/monitor/export", () => {
  it("passes the backend's file on, with the log's filters only", async () => {
    fetchMock.mockResolvedValue(csvFile());
    const res = await GET(new Request("http://app/admin/monitor/export?log=crawl&status=failed&from=2026-12-01&page=3"));
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend:8080/api/v1/admin/monitor/crawls/export?status=failed&from=2026-12-01");
    expect(fetchMock.mock.calls[0][1].headers.authorization).toBe("Bearer tok");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe("attachment; filename=crawl-log-2026-12-09.csv");
    expect(res.headers.get("x-other")).toBeNull();
    expect(await res.text()).toContain("started_at,status");
  });

  it("asks the activity log of the category", async () => {
    fetchMock.mockResolvedValue(csvFile());
    await GET(new Request("http://app/admin/monitor/export?log=takedowns&status=done"));
    expect(fetchMock.mock.calls[0][0]).toBe("http://backend:8080/api/v1/admin/monitor/activity/export?status=done&category=takedowns");
  });

  it("refuses an unknown log and sends a missing or expired session to the login page", async () => {
    expect((await GET(new Request("http://app/admin/monitor/export?log=editors"))).status).toBe(404);
    fetchMock.mockResolvedValue(Response.json({ error: "Not logged in" }, { status: 401 }));
    const expired = await GET(new Request("http://app/admin/monitor/export?log=crawl"));
    expect(expired.headers.get("location")).toBe("http://app/admin/login");
    cookie.value = undefined;
    const none = await GET(new Request("http://app/admin/monitor/export?log=crawl"));
    expect(none.headers.get("location")).toBe("http://app/admin/login");
  });

  it("passes a refused filter on with its message", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "The end date is before the start date" }, { status: 422 }));
    const res = await GET(new Request("http://app/admin/monitor/export?log=crawl&from=2026-12-09&to=2026-12-01"));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: "The end date is before the start date" });
  });
});
