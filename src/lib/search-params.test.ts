import { describe, expect, it } from "vitest";
import { DEFAULT_QUERY, fromSearchParams, parsePage, searchHref, toSearchString } from "./search-params";

describe("search params", () => {
  it("đọc bộ lọc từ URL", () => {
    expect(fromSearchParams(new URLSearchParams("q=+shop+&category=du-lich&range=7d&sort=oldest"))).toEqual({
      q: "shop",
      category: "du-lich",
      range: "7d",
      sort: "oldest",
      page: 1,
    });
    expect(fromSearchParams(new URLSearchParams("page=3")).page).toBe(3);
  });

  it("trang: chỉ nhận số nguyên dương, trang 1 không ghi lên URL", () => {
    expect(["0", "-1", "1.5", "abc", null].map(parsePage)).toEqual([1, 1, 1, 1, 1]);
    expect(parsePage("12")).toBe(12);
    expect(searchHref({ q: "shop", page: 1 })).toBe("/search?q=shop");
    expect(searchHref({ q: "shop", page: 2 })).toBe("/search?q=shop&page=2");
  });

  it("giá trị lạ hoặc thiếu thì dùng mặc định", () => {
    // "Không Có" is not slug-shaped (spaces, capitals, diacritics), so it is not a topic
    expect(fromSearchParams(new URLSearchParams("category=Kh%C3%B4ng+C%C3%B3&range=1y&sort=severity"))).toEqual(DEFAULT_QUERY);
    expect(fromSearchParams(new URLSearchParams(""))).toEqual(DEFAULT_QUERY);
  });

  // Editors can add topics, so the 25 built-in values are not the whole list: a slug-shaped category is
  // passed on and the backend decides, instead of quietly becoming "all"
  it("giữ chủ đề biên tập viên tự thêm", () => {
    expect(fromSearchParams(new URLSearchParams("category=hang-gia")).category).toBe("hang-gia");
    expect(fromSearchParams(new URLSearchParams(`category=${"x".repeat(61)}`)).category).toBe("all");
  });

  it("ghi URL gọn, bỏ giá trị mặc định", () => {
    expect(toSearchString({ q: "Cầu Giấy" })).toBe("q=C%E1%BA%A7u+Gi%E1%BA%A5y");
    expect(toSearchString({ q: "  ", category: "all", range: "7d" })).toBe("");
    expect(toSearchString({ range: "today" })).toBe("range=today");
    expect(searchHref({ category: "lua-dao", range: "all" })).toBe("/search?category=lua-dao&range=all");
    expect(searchHref({})).toBe("/search");
  });

  it("đọc lại đúng thứ đã ghi", () => {
    const q = {
      q: "vé concert",
      category: "su-kien",
      range: "30d",
      sort: "oldest",
      page: 2,
    } as const;
    expect(fromSearchParams(new URLSearchParams(toSearchString(q)))).toEqual(q);
  });
});
