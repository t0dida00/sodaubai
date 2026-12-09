// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { channel } from "@/test/admin-fixtures";

const session = vi.hoisted(() => ({ token: "tok" as string | null }));
vi.mock("@/server/admin-session", () => ({ LOGIN_PATH: "/admin/login", getSessionToken: async () => session.token }));
vi.mock("@/server/admin-api", async (original) => {
  const real = await original<typeof import("@/server/admin-api")>();
  return { ...real, adminApi: { listChannels: vi.fn(async () => [channel()]) } };
});

const { GET } = await import("./route");
const { adminApi, AdminApiError } = await import("@/server/admin-api");

describe("GET /admin/channels/export", () => {
  afterEach(() => {
    session.token = "tok";
  });

  it("downloads the channels as a CSV file", async () => {
    const res = await GET(new Request("http://localhost/admin/channels/export"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="Channels_Export_\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.csv"$/);
    // Read the raw bytes: text() would drop the byte order mark
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await res.arrayBuffer());
    expect(text.startsWith("\uFEFFChannel,Link,Group ID,Members,Crawl interval,Bot,Status\r\n")).toBe(true);
    expect(text).toContain("Review Sài Gòn,https://facebook.com/groups/reviewsaigon,,12400,60,Bot Sài Gòn 1,Tracked");
    expect(adminApi.listChannels).toHaveBeenCalledWith("tok");
  });

  it("sends a visitor without a session, or with an expired one, to the login page", async () => {
    session.token = null;
    let res = await GET(new Request("http://localhost/admin/channels/export"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/admin/login");
    session.token = "old";
    vi.mocked(adminApi.listChannels).mockRejectedValueOnce(new AdminApiError(401, "Session expired"));
    res = await GET(new Request("http://localhost/admin/channels/export"));
    expect(res.headers.get("location")).toBe("http://localhost/admin/login");
  });
});
