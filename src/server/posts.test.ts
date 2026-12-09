// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as getPostsRoute } from "@/app/api/posts/route";
import { DATA_ERROR_MESSAGE } from "./api-error";
import * as mock from "./mock/query";
import { getPost, getRelatedPosts, listPostIds, listPosts } from "./posts";

// "use cache" and cacheLife only work inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const DEFAULT_QUERY = { q: "", category: "all", range: "today", sort: "newest", page: 1 } as const;

describe("without BACKEND_URL", () => {
  it("reads the mock data", async () => {
    expect(await listPostIds()).toEqual(mock.listPostIds());
    expect(await getPost("p1")).toEqual(mock.getPost("p1"));
    expect(await getRelatedPosts("p1")).toEqual(mock.getRelatedPosts("p1"));
  });
});

describe("with BACKEND_URL", () => {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.stubEnv("BACKEND_URL", "http://backend:8080/");
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllEnvs());

  const calledUrl = () => String(fetchMock.mock.calls[0][0]);

  it("calls the versioned backend API with every filter", async () => {
    fetchMock.mockResolvedValue(json(mock.listPosts(DEFAULT_QUERY)));
    await listPosts({ ...DEFAULT_QUERY, q: "cầu giấy", page: 2 });
    expect(calledUrl()).toBe(
      "http://backend:8080/api/v1/posts?q=c%E1%BA%A7u+gi%E1%BA%A5y&category=all&range=today&sort=newest&page=2",
    );
  });

  it("returns the backend's post, and null / [] when it answers 404", async () => {
    fetchMock.mockResolvedValueOnce(json(mock.getPost("p1")));
    expect(await getPost("p1")).toEqual(mock.getPost("p1"));
    expect(calledUrl()).toBe("http://backend:8080/api/v1/posts/p1");

    fetchMock.mockResolvedValue(json({ error: "Không tìm thấy bài đăng" }, 404));
    expect(await getPost("khong-co")).toBeNull();
    expect(await getRelatedPosts("khong-co")).toEqual([]);
  });

  it("route handlers answer a JSON 502 when the backend fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json({ error: "boom" }, 500));
    const res = await getPostsRoute(new NextRequest("http://localhost/api/posts"));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: DATA_ERROR_MESSAGE });
  });
});
