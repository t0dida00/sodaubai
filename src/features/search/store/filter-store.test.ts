import { expect, it } from "vitest";
import { useFilterStore } from "./filter-store";

it("store giữ nội dung đang gõ và đường dẫn tìm gần nhất", () => {
  const s = () => useFilterStore.getState();
  expect(s().draft).toBe("");
  expect(s().lastSearchHref).toBe("/search");
  s().setDraft("shop");
  s().setLastSearchHref("/search?q=shop");
  expect(s().draft).toBe("shop");
  expect(s().lastSearchHref).toBe("/search?q=shop");
});
