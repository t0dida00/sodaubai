// @vitest-environment node
import { expect, it } from "vitest";
import type { MetaResponse } from "@/types/post";
import { GET } from "./route";

it("GET /api/meta trả về thời điểm cập nhật và danh sách group đang theo dõi", async () => {
  const body = (await (await GET()).json()) as MetaResponse;
  expect(body.lastUpdated).toBe("2026-12-06T22:00:00+07:00");
  expect(body.groupsFollowed).toBe(5);
  expect(body.groups.map((g) => g.name)).toEqual([
    "Review Sài Gòn",
    "Hóng biến Hà Nội",
    "Review Đà Nẵng",
    "Hội mê Đà Lạt",
    "Cư dân Thủ Đức",
  ]);
  // post counts come from the data; the total matches the 38 mock posts
  expect(body.groups.reduce((n, g) => n + g.postCount, 0)).toBe(38);
  expect(body.groups.every((g) => g.postCount > 0)).toBe(true);
  expect(body.groups[0]).toMatchObject({
    id: "review-sai-gon",
    url: "https://example.com/groups/review-sai-gon",
    logo: "/mock/groups/review-sai-gon.svg",
  });
  expect(body.groups[4].logo).toBeNull();
  // Topics that have posts, in the order of the topic list, with their number of posts
  expect(body.topics.slice(0, 2)).toEqual([
    { value: "au-da", count: expect.any(Number) },
    { value: "lua-dao", count: 8 },
  ]);
  expect(body.topics.every((t) => t.count > 0)).toBe(true);
  // "Đang hot": the first kind of the posts' subjects, the most posts first, at most 5
  expect(body.keywords).toEqual(["Shop điện thoại", "Shop online", "Nhà hàng", "Trung tâm ngoại ngữ", "Ứng dụng giao hàng"]);
});
