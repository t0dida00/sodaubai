import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DEFAULT_QUERY, searchHref } from "@/lib/search-params";
import { Pagination, pageCount, pageItems } from "./pagination";

describe("Pagination", () => {
  it("rút gọn danh sách trang khi có nhiều trang", () => {
    expect(pageItems(1, 2)).toEqual([1, 2]);
    expect(pageItems(1, 4)).toEqual([1, 2, "gap", 4]);
    expect(pageItems(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]);
    expect(pageItems(3, 4)).toEqual([1, 2, 3, 4]);
  });

  it("tính số trang, ít nhất 1", () => {
    expect(pageCount({ matched: 0, pageSize: 10 })).toBe(1);
    expect(pageCount({ matched: 10, pageSize: 10 })).toBe(1);
    expect(pageCount({ matched: 38, pageSize: 10 })).toBe(4);
  });

  it("chỉ 1 trang thì không hiện", () => {
    const { container } = render(<Pagination href={(n) => searchHref({ ...DEFAULT_QUERY, page: n })} page={1} count={1} from={1} to={8} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("trang giữa: có cả trang trước và trang sau, giữ bộ lọc", () => {
    render(<Pagination
        href={(n) => searchHref({ ...DEFAULT_QUERY, q: "shop", range: "all", page: n })}
        page={5} count={10} from={41} to={50} />);
    const nav = within(screen.getByRole("navigation", { name: "Phân trang" }));
    expect(nav.getByRole("link", { name: /Trang trước/ })).toHaveAttribute("href", "/search?q=shop&range=all&page=4");
    expect(nav.getByRole("link", { name: /Trang sau/ })).toHaveAttribute("href", "/search?q=shop&range=all&page=6");
    expect(nav.getByText("5")).toHaveAttribute("aria-current", "page");
    expect(nav.getAllByText("…")).toHaveLength(2);
    expect(nav.getByText("Đang xem 41–50, trang 5/10.")).toBeInTheDocument();
    // Previous/next are icon-only; the text is for screen readers only
    expect(nav.getByText("Trang trước")).toHaveClass("sr-only");
    expect(nav.getByText("Trang trước")).not.toHaveClass("sm:not-sr-only");
    expect(nav.getByText("Trang sau")).toHaveClass("sr-only");
  });
});
