// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { newsSource } from "@/test/admin-fixtures";

const session = vi.hoisted(() => ({ token: "tok" as string | null }));
vi.mock("@/server/admin-session", () => ({ LOGIN_PATH: "/admin/login", getSessionToken: async () => session.token }));
vi.mock("@/server/admin-api", async (original) => {
  const real = await original<typeof import("@/server/admin-api")>();
  return { ...real, adminApi: { listNewsSources: vi.fn(async () => [newsSource({ name: "VnExpress", domain: "vnexpress.net" })]) } };
});

const { GET } = await import("./route");
const { adminApi, AdminApiError } = await import("@/server/admin-api");

describe("GET /admin/news-sources/export", () => {
  afterEach(() => {
    session.token = "tok";
  });

  it("downloads the news sites as a CSV file", async () => {
    const res = await GET(new Request("http://localhost/admin/news-sources/export"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="NewsSites_Export_\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.csv"$/);
    // Read the raw bytes: text() would drop the byte order mark
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await res.arrayBuffer());
    expect(text.startsWith("\uFEFFSite,Domain,Status\r\n")).toBe(true);
    expect(text).toContain("VnExpress,vnexpress.net,In use");
    expect(adminApi.listNewsSources).toHaveBeenCalledWith("tok");
  });

  it("sends a visitor without a session, or with an expired one, to the login page", async () => {
    session.token = null;
    let res = await GET(new Request("http://localhost/admin/news-sources/export"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/admin/login");
    session.token = "old";
    vi.mocked(adminApi.listNewsSources).mockRejectedValueOnce(new AdminApiError(401, "Session expired"));
    res = await GET(new Request("http://localhost/admin/news-sources/export"));
    expect(res.headers.get("location")).toBe("http://localhost/admin/login");
  });
});
