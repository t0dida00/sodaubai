// @vitest-environment node
import { expect, it } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

it("sitemap.xml: trang chủ, 38 bài, trang pháp lý; không có trang tìm kiếm", async () => {
  const urls = (await sitemap()).map((e) => e.url);
  expect(urls[0]).toBe("http://localhost:3000/");
  expect(urls.filter((u) => u.includes("/posts/"))).toHaveLength(38);
  expect(urls).toContain("http://localhost:3000/terms");
  expect(urls).toContain("http://localhost:3000/privacy");
  expect(urls.some((u) => u.includes("/search"))).toBe(false);
  const p1 = (await sitemap()).find((e) => e.url.endsWith("/posts/p1"))!;
  expect(p1.lastModified).toBe("2026-12-06T23:00:00+07:00");
});

it("robots.txt: cho phép thu thập, chặn API, trỏ tới sitemap", () => {
  expect(robots()).toEqual({
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] },
    sitemap: "http://localhost:3000/sitemap.xml",
  });
});
