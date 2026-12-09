import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminApiError, NO_BACKEND_MESSAGE, UNREACHABLE_MESSAGE, adminApi } from "./admin-api";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("admin API client", () => {
  beforeEach(() => vi.stubEnv("BACKEND_URL", "http://backend:8080/"));
  afterEach(() => vi.unstubAllEnvs());

  it("sends the session token and JSON body to the versioned admin path", async () => {
    const fetchMock = vi.fn(async () => json({ id: "d1", state: "published" }));
    vi.stubGlobal("fetch", fetchMock);

    await adminApi.setState("tok", "d 1", "published");

    expect(fetchMock).toHaveBeenCalledWith("http://backend:8080/api/v1/admin/posts/d%201/state", {
      method: "POST",
      headers: { accept: "application/json", authorization: "Bearer tok", "content-type": "application/json" },
      body: JSON.stringify({ state: "published" }),
      cache: "no-store",
    });
  });

  it("sends the internal token, and the visitor's address on login", async () => {
    vi.stubEnv("INTERNAL_TOKEN", "t".repeat(40));
    const fetchMock = vi.fn(async () => json({ token: "s" }));
    vi.stubGlobal("fetch", fetchMock);

    await adminApi.login("a@b.vn", "mat-khau", "203.0.113.9");

    expect(fetchMock).toHaveBeenCalledWith("http://backend:8080/api/v1/admin/login", {
      method: "POST",
      headers: {
        accept: "application/json",
        "x-internal-token": "t".repeat(40),
        "x-client-ip": "203.0.113.9",
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: "a@b.vn", password: "mat-khau" }),
      cache: "no-store",
    });
  });

  it("passes the backend's message through", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: "Title không được để trống" }, 422)));
    const error = await adminApi.getPost("tok", "d1").catch((e) => e);
    expect(error).toBeInstanceOf(AdminApiError);
    expect(error).toMatchObject({ status: 422, message: "Title không được để trống" });
  });

  it("returns nothing for 204", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    await expect(adminApi.logout("tok")).resolves.toBeUndefined();
  });

  it("turns network failures into a 503 with a readable message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    await expect(adminApi.me("tok")).rejects.toMatchObject({ status: 503, message: UNREACHABLE_MESSAGE });
  });

  it("refuses to run without BACKEND_URL", async () => {
    vi.stubEnv("BACKEND_URL", "");
    await expect(adminApi.login("a@b.vn", "x")).rejects.toMatchObject({ status: 503, message: NO_BACKEND_MESSAGE });
  });

  it.each([
    ["dashboard", () => adminApi.dashboard("tok"), "GET", "/dashboard", undefined],
    ["create post", () => adminApi.createPost("tok", { groupId: "g" } as never), "POST", "/posts", { groupId: "g" }],
    ["list channels", () => adminApi.listChannels("tok"), "GET", "/channels", undefined],
    ["update channel", () => adminApi.updateChannel("tok", "kênh a", { name: "A" } as never), "PUT", "/channels/k%C3%AAnh%20a", { name: "A" }],
    ["list news sources", () => adminApi.listNewsSources("tok"), "GET", "/news-sources", undefined],
    ["create news source", () => adminApi.createNewsSource("tok", { name: "A" } as never), "POST", "/news-sources", { name: "A" }],
    ["update news source", () => adminApi.updateNewsSource("tok", 3, { name: "A" } as never), "PUT", "/news-sources/3", { name: "A" }],
    ["create bot", () => adminApi.createBot("tok", { label: "B" } as never), "POST", "/bots", { label: "B" }],
    ["update bot", () => adminApi.updateBot("tok", 7, { label: "B" } as never), "PUT", "/bots/7", { label: "B" }],
    ["automation", () => adminApi.automation("tok"), "GET", "/automation", undefined],
    ["crawl log", () => adminApi.crawlLog("tok", { page: 1 }), "GET", "/monitor/crawls?page=1", undefined],
    [
      "filtered crawl log",
      () => adminApi.crawlLog("tok", { status: "failed", group: "nhóm a", page: 2 }),
      "GET",
      "/monitor/crawls?page=2&status=failed&group=nh%C3%B3m+a",
      undefined,
    ],
    ["activity log", () => adminApi.activityLog("tok", "takedowns", 3), "GET", "/monitor/activity?category=takedowns&page=3", undefined],
    [
      "activity log of one status",
      () => adminApi.activityLog("tok", "posts", 1, 50, { status: "published" }),
      "GET",
      "/monitor/activity?category=posts&page=1&pageSize=50&status=published",
      undefined,
    ],
    [
      "import news sites",
      () => adminApi.importNewsSources("tok", [{ line: 2, name: "VnExpress", domain: "vnexpress.net", active: true }]),
      "POST",
      "/news-sources/import",
      { rows: [{ line: 2, name: "VnExpress", domain: "vnexpress.net", active: true }] },
    ],
    [
      "import channels",
      () => adminApi.importChannels("tok", [{ line: 2, name: "A", url: "", externalId: "", members: 0, crawlIntervalMinutes: 0, bot: "" }]),
      "POST",
      "/channels/import",
      { rows: [{ line: 2, name: "A", url: "", externalId: "", members: 0, crawlIntervalMinutes: 0, bot: "" }] },
    ],
    ["suggested posts", () => adminApi.listPostRequests("tok", "done", 2), "GET", "/post-requests?status=done&page=2", undefined],
    [
      "decide suggested posts",
      () => adminApi.decidePostRequests("tok", [3, 4], "dismissed"),
      "POST",
      "/post-requests/status",
      { ids: [3, 4], status: "dismissed" },
    ],
    [
      "crawl log in a date range",
      () => adminApi.crawlLog("tok", { page: 1, pageSize: 50, from: "2026-12-01", to: "2026-12-08" }),
      "GET",
      "/monitor/crawls?page=1&from=2026-12-01&to=2026-12-08&pageSize=50",
      undefined,
    ],
    [
      "activity log in a date range",
      () => adminApi.activityLog("tok", "posts", 1, 50, { from: "2026-12-05" }),
      "GET",
      "/monitor/activity?category=posts&page=1&pageSize=50&from=2026-12-05",
      undefined,
    ],
    ["update settings", () => adminApi.updateSettings("tok", { hfModel: "a/b" } as never), "PUT", "/settings", { hfModel: "a/b" }],
  ])("%s → %s %s", async (_name, call, method, path, body) => {
    const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => json({}));
    vi.stubGlobal("fetch", fetchMock);
    await call();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`http://backend:8080/api/v1/admin${path}`);
    expect(init.method).toBe(method);
    expect(init.body).toBe(body === undefined ? undefined : JSON.stringify(body));
  });
});
