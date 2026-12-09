// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { PostsResponse } from "@/types/post";
import { GET } from "./route";

async function list(params: Record<string, string> = {}) {
  const url = new URL("http://localhost/api/posts");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await GET(new NextRequest(url));
  expect(res.status).toBe(200);
  return (await res.json()) as PostsResponse;
}

const ids = (r: PostsResponse) => r.items.map((p) => p.id);

describe("GET /api/posts", () => {
  it("mặc định: 7 ngày qua, mới nhất trước, trang 1 gồm 10 bài", async () => {
    const r = await list();
    expect(ids(r)).toEqual(["p9", "p1", "p10", "p11", "p12", "p13", "p2", "p14", "p15", "p3"]);
    expect(r).toMatchObject({ total: 28, matched: 28, page: 1, pageSize: 10 });
    // An unknown range falls back to the same default
    expect((await list({ range: "nam-ngoai" })).total).toBe(28);
  });

  it("hôm nay: chỉ các bài đăng trong ngày", async () => {
    expect(await list({ range: "today" })).toMatchObject({ total: 20, matched: 20, page: 1, pageSize: 10 });
  });

  it("trang 2 nối tiếp trang 1, không trùng bài", async () => {
    const r = await list({ page: "2" });
    expect(ids(r)).toEqual(["p16", "p17", "p4", "p18", "p19", "p20", "p5", "p21", "p6", "p22"]);
    expect(r.page).toBe(2);
    const first = ids(await list());
    expect(ids(r).some((id) => first.includes(id))).toBe(false);
  });

  it("trang vượt quá thì trả trang cuối; trang không hợp lệ thì về trang 1", async () => {
    const last = await list({ range: "all", page: "99" });
    expect(last.page).toBe(4);
    expect(last.items).toHaveLength(8); // 38 posts = 10 + 10 + 10 + 8
    expect((await list({ page: "0" })).page).toBe(1);
    expect((await list({ page: "abc" })).page).toBe(1);
    expect(ids(await list({ page: "-2" }))).toEqual(["p9", "p1", "p10", "p11", "p12", "p13", "p2", "p14", "p15", "p3"]);
  });

  it("không có kết quả thì vẫn là trang 1", async () => {
    const r = await list({ q: "khong co ket qua nao", page: "3" });
    expect(r).toMatchObject({ items: [], matched: 0, page: 1 });
  });

  it("sắp xếp cũ nhất trước", async () => {
    const r = await list({ sort: "oldest", range: "today" });
    expect(ids(r).slice(0, 4)).toEqual(["p22", "p6", "p21", "p5"]);
  });

  it("sort không hợp lệ (vd. 'severity' đã bỏ) thì vẫn trả mới nhất", async () => {
    const r = await list({ sort: "severity" });
    expect(ids(r)).toEqual(["p9", "p1", "p10", "p11", "p12", "p13", "p2", "p14", "p15", "p3"]);
  });

  it("lọc theo khoảng thời gian", async () => {
    expect((await list({ range: "7d" })).total).toBe(28);
    expect((await list({ range: "30d" })).total).toBe(38);
    expect((await list({ range: "all" })).total).toBe(38);
  });

  it("lọc theo chủ đề", async () => {
    expect(ids(await list({ category: "lua-dao", range: "today" }))).toEqual(["p9", "p1", "p12", "p21", "p6"]);
    expect(ids(await list({ category: "lua-dao", range: "all" }))).toEqual([
      "p9",
      "p1",
      "p12",
      "p21",
      "p6",
      "p7",
      "p30",
      "p31",
    ]);
    expect(ids(await list({ category: "cu-dan", range: "today" }))).toEqual(["p13", "p20", "p5"]);
    expect(ids(await list({ category: "du-lich", range: "today" }))).toEqual(["p16", "p4"]);
    expect(ids(await list({ category: "tieng-on", range: "all" }))).toEqual(["p8", "p36"]);
    expect(ids(await list({ category: "showbiz", range: "today" }))).toEqual([]);
  });

  it("tìm không phân biệt dấu, khớp nhiều từ", async () => {
    expect(ids(await list({ q: "cau giay" }))).toEqual(["p12", "p2"]);
    expect(ids(await list({ q: "Shop mẫu A" }))).toEqual(["p1"]);
    expect(ids(await list({ q: "da lat homestay" }))).toEqual(["p4"]);
  });

  it("từ khóa 1 ký tự phải khớp nguyên từ", async () => {
    // "a" must not match inside "Shop mẫu E" or other words
    expect(ids(await list({ q: "shop mau a", range: "all" }))).toEqual(["p1"]);
    expect(ids(await list({ q: "page mau d", range: "all" }))).toEqual(["p6"]);
  });

  it("từ khóa có dấu phải khớp đúng dấu", async () => {
    // "quan mau" matches "Quận", "quảng"…; "quán mẫu" only matches restaurant (quán) names
    expect(ids(await list({ q: "quán mẫu", range: "all" }))).toEqual(["p3", "p24"]);
    expect((await list({ q: "quan mau", range: "all" })).matched).toBeGreaterThan(2);
  });

  it("bài chứa nguyên cụm từ được xếp trước, sau đó theo thời gian", async () => {
    const r = await list({ q: "dong da", range: "all" });
    expect(r.matched).toBeGreaterThan(1);
    expect(ids(r)[0]).toBe("p10"); // p10 is located in "Đống Đa, Hà Nội"
    const rest = r.items.slice(1).map((p) => p.postedAt);
    expect(rest).toEqual([...rest].sort().reverse());
    // a single word keeps chronological order
    const one = await list({ q: "shop", range: "all" });
    expect(one.items.map((p) => p.postedAt)).toEqual(
      one.items
        .map((p) => p.postedAt)
        .sort()
        .reverse(),
    );
  });

  it("tìm theo tag và tên group", async () => {
    expect(ids(await list({ q: "du lich", range: "today" }))).toEqual(["p16", "p4"]);
    expect(ids(await list({ q: "Hóng biến", range: "today" }))).toEqual(["p10", "p12", "p2", "p17", "p18", "p6"]);
  });

  it("total đếm theo khoảng thời gian, không theo từ khóa", async () => {
    const r = await list({ q: "khong co ket qua nao" });
    expect(r.items).toHaveLength(0);
    expect(r.total).toBe(28);
  });

  it("danh sách không trả kèm nội dung chi tiết", async () => {
    const r = await list();
    expect(r.items[0]).not.toHaveProperty("content");
    expect(r).not.toHaveProperty("lastUpdated");
  });
});
