// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DETAILS } from "@/server/mock/details";
import { POSTS } from "@/server/mock/posts";
import type { PostDetail } from "@/types/post";
import { GET } from "./route";

const call = (id: string) =>
  GET(new Request(`http://localhost/api/posts/${id}`), {
    params: Promise.resolve({ id }),
  } as RouteContext<"/api/posts/[id]">);

describe("GET /api/posts/[id]", () => {
  it("trả về bài kèm phần chi tiết", async () => {
    const res = await call("p1");
    expect(res.status).toBe(200);
    const post = (await res.json()) as PostDetail;
    expect(post.id).toBe("p1");
    expect(post.summary).toMatch(/nhận cọc/);
    expect(post.media).toHaveLength(3);
    // Reactions, comments and shares are not part of the contract
    expect(post).not.toHaveProperty("engagement");
    expect(post.archive.externalId).toBe("fb_7712093");
  });

  it("trả 404 kèm thông báo khi không có bài", async () => {
    const res = await call("khong-ton-tai");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Không tìm thấy bài đăng" });
  });

  it("mọi bài trong danh sách đều có dữ liệu chi tiết", () => {
    for (const p of POSTS) expect(DETAILS[p.id], p.id).toBeDefined();
  });
});
