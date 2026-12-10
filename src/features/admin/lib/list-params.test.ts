import { describe, expect, it } from "vitest";
import { adminListHref, defaultFilters, isFiltered, parseListParams } from "./list-params";

describe("admin list URL", () => {
  it("leaves out the default tab and page 1", () => {
    expect(adminListHref("draft")).toBe("/admin/posts");
    expect(adminListHref("draft", 2)).toBe("/admin/posts?page=2");
    expect(adminListHref("published", 3)).toBe("/admin/posts?state=published&page=3");
  });

  it("writes only the filters that differ from the default (every label, on every tab)", () => {
    // The review queue defaults to Relevant, so that is the value left out and "all" is written.
    expect(adminListHref("draft", 1, { relevance: "relevant" })).toBe("/admin/posts");
    expect(adminListHref("draft", 1, { relevance: "all" })).toBe("/admin/posts?relevance=all");
    expect(adminListHref("draft", 2, { relevance: "unknown", group: "review-sai-gon", origin: "manual" })).toBe(
      "/admin/posts?relevance=unknown&group=review-sai-gon&origin=manual&page=2",
    );
    expect(adminListHref("published", 1, { relevance: "all" })).toBe("/admin/posts?state=published");
    expect(adminListHref("published", 1, { relevance: "relevant", origin: "all" })).toBe(
      "/admin/posts?state=published&relevance=relevant",
    );
  });

  it("falls back to the review queue, page 1 and the default filters on bad input", () => {
    expect(parseListParams({})).toEqual({ state: "draft", page: 1, filters: defaultFilters("draft") });
    expect(parseListParams({}).filters).toEqual({ relevance: "relevant", group: "", origin: "all", title: "" });
    expect(parseListParams({ state: "nope", page: "-4", relevance: "maybe", origin: "robot" })).toEqual({
      state: "draft",
      page: 1,
      filters: { relevance: "relevant", group: "", origin: "all", title: "" },
    });
    expect(parseListParams({ state: "rejected", page: "2" })).toEqual({
      state: "rejected",
      page: 2,
      filters: { relevance: "all", group: "", origin: "all", title: "" },
    });
  });

  it("reads the filters, and round-trips with adminListHref", () => {
    const filters = { relevance: "irrelevant", group: "hong-bien", origin: "ai", title: "quán phở" } as const;
    expect(parseListParams({ relevance: "irrelevant", group: "hong-bien", origin: "ai", title: " quán phở " }).filters).toEqual(filters);
    expect(parseListParams({ relevance: "all" }).filters.relevance).toBe("all");
    const href = adminListHref("removed", 4, filters);
    const sp = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(parseListParams(sp)).toEqual({ state: "removed", page: 4, filters });
  });

  it("writes the title search, trimmed, and leaves it out when empty", () => {
    expect(adminListHref("draft", 1, { title: "  quán phở " })).toBe("/admin/posts?title=qu%C3%A1n+ph%E1%BB%9F");
    expect(adminListHref("draft", 1, { title: "   " })).toBe("/admin/posts");
    expect(isFiltered({ relevance: "all", group: "", origin: "all", title: "phở" })).toBe(true);
  });

  it("knows when the list shows less than its whole tab", () => {
    // The review queue opens on Relevant, which is a filter: the list does show less than the tab.
    expect(isFiltered(defaultFilters("draft"))).toBe(true);
    expect(isFiltered(defaultFilters("published"))).toBe(false);
    expect(isFiltered({ relevance: "all", group: "g", origin: "all" })).toBe(true);
  });
});
