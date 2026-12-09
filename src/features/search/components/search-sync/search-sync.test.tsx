import { act, render } from "@testing-library/react";
import { expect, it } from "vitest";
import { useFilterStore } from "@/features/search/store/filter-store";
import { setTestUrl } from "@/test/navigation";
import { SearchSync } from "./search-sync";

it("URL đổi thì ô tìm kiếm hiện đúng từ khóa và ghi nhớ đường dẫn để quay lại", () => {
  setTestUrl("/search?q=shop&category=lua-dao&foo=bar");
  render(<SearchSync />);
  expect(useFilterStore.getState().draft).toBe("shop");
  expect(useFilterStore.getState().lastSearchHref).toBe("/search?q=shop&category=lua-dao");

  act(() => setTestUrl("/search?q=da+lat"));
  expect(useFilterStore.getState().draft).toBe("da lat");
  expect(useFilterStore.getState().lastSearchHref).toBe("/search?q=da+lat");
});
