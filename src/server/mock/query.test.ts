// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POSTS } from "@/server/mock/posts";
import { getRelatedPosts, listPostIds, RELATED_LIMIT } from "./query";

describe("listPostIds", () => {
  it("trả mọi bài có đủ chi tiết", () => {
    expect(listPostIds()).toHaveLength(38);
    expect(listPostIds()).toContain("p1");
  });
});

describe("getRelatedPosts", () => {
  it("ưu tiên bài có nhiều chip chung nhất, rồi bài mới hơn; không gồm chính bài đó", () => {
    // p1: #Lừa đảo #Mua bán online
    const related = getRelatedPosts("p1");
    expect(related).toHaveLength(RELATED_LIMIT);
    expect(related.map((p) => p.id)).not.toContain("p1");
    const p1 = POSTS.find((p) => p.id === "p1")!;
    for (const p of related) expect(p.tags.some((t) => p1.tags.includes(t))).toBe(true);
    // p28 shares "Mua bán online"; posts sharing 2 chips (if any) come before posts sharing 1 chip
    const shared = related.map((p) => p.tags.filter((t) => p1.tags.includes(t)).length);
    expect(shared).toEqual([...shared].sort((a, b) => b - a));
  });

  it("không có bài cùng chip thì lấy các bài mới nhất", () => {
    // p25 has #Showbiz #Sự kiện; only p6 shares "Sự kiện" → 1 post with a shared chip + 3 newest posts
    const related = getRelatedPosts("p25");
    expect(related[0].id).toBe("p6");
    expect(related.slice(1).map((p) => p.id)).toEqual(["p9", "p1", "p10"]);
  });

  it("gắn logo group để hiện avatar; id lạ thì rỗng", () => {
    expect(getRelatedPosts("p1")[0].source).toHaveProperty("logo");
    expect(getRelatedPosts("khong-co")).toEqual([]);
  });
});
