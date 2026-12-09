import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { MetaResponse } from "@/types/post";
import { mockApi, renderWithClient } from "@/test/utils";
import { currentTestUrl, router, setTestUrl } from "@/test/navigation";
import { FilterBar } from "./filter-bar";

/** Renders with /api/meta on the mock data (posts in all 25 topics). */
function render(ui: React.ReactElement) {
  mockApi();
  return renderWithClient(ui);
}

const radio = (name: string) => screen.getByRole("radio", { name });

describe("FilterBar", () => {
  it("hiện các chủ đề có bài trên một hàng cuộn ngang, chủ đề trên URL được chọn", async () => {
    setTestUrl("/search?q=shop&category=du-lich");
    render(<FilterBar />);
    const group = screen.getByRole("radiogroup", { name: "Lọc theo chủ đề" });
    // The mock has posts in every topic: "Tất cả" + 25
    await vi.waitFor(() => expect(within(group).getAllByRole("radio")).toHaveLength(26));
    expect(group).toHaveClass("overflow-x-auto");
    // Right edge fades via a mask on the chip row itself, no more white overlay (which used to hard-cut the hovered chip)
    expect(group.className).toContain("[mask-image:linear-gradient(");
    expect(group.parentElement!.querySelector(".bg-gradient-to-l")).toBeNull();
    expect(radio("Du lịch")).toHaveAttribute("aria-checked", "true");
    expect(radio("Tất cả")).toHaveAttribute("aria-checked", "false");
  });

  it("có vạch ngăn giữa chủ đề và bộ lọc (màn hình rộng)", () => {
    setTestUrl("/search");
    render(<FilterBar />);
    const divider = screen.getByTestId("filter-divider");
    expect(divider).toHaveAttribute("aria-hidden");
    expect(divider).toHaveClass("lg:block", "bg-line-strong");
    // sits between the topic row and the two filters
    const group = screen.getByRole("radiogroup", { name: "Lọc theo chủ đề" });
    expect(group.compareDocumentPosition(divider) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      divider.compareDocumentPosition(screen.getByLabelText("Thời gian")) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("chủ đề đang chọn được cuộn vào vùng nhìn thấy", () => {
    const calls: Element[] = [];
    Element.prototype.scrollIntoView = function () {
      calls.push(this);
    };
    setTestUrl("/search?category=am-thuc");
    render(<FilterBar />);
    expect(calls.at(-1)).toBe(radio("Ẩm thực"));
    // @ts-expect-error clean up the mock
    delete Element.prototype.scrollIntoView;
  });

  it("chọn chủ đề thay URL, giữ từ khóa", async () => {
    const user = userEvent.setup();
    setTestUrl("/search?q=shop");
    render(<FilterBar />);
    await user.click(await screen.findByRole("radio", { name: "Lừa đảo" }));
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(currentTestUrl()).toBe("/search?q=shop&category=lua-dao");
    expect(radio("Lừa đảo")).toHaveAttribute("aria-checked", "true");
  });

  it("đổi Thời gian và Sắp xếp", async () => {
    const user = userEvent.setup();
    setTestUrl("/search?q=shop");
    render(<FilterBar />);
    await user.selectOptions(screen.getByLabelText("Thời gian"), "all");
    expect(currentTestUrl()).toBe("/search?q=shop&range=all");
    const sort = screen.getByLabelText("Sắp xếp");
    expect(
      within(sort)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Mới nhất", "Cũ nhất"]);
    await user.selectOptions(sort, "oldest");
    expect(currentTestUrl()).toBe("/search?q=shop&range=all&sort=oldest");
  });

  it("đổi bộ lọc khi đang ở trang 3 thì quay về trang 1", async () => {
    const user = userEvent.setup();
    setTestUrl("/search?range=all&page=3");
    render(<FilterBar />);
    await user.click(await screen.findByRole("radio", { name: "Lừa đảo" }));
    expect(currentTestUrl()).toBe("/search?category=lua-dao&range=all");
    setTestUrl("/search?range=all&page=3");
    await user.selectOptions(screen.getByLabelText("Sắp xếp"), "oldest");
    expect(currentTestUrl()).toBe("/search?range=all&sort=oldest");
  });

  it("không có bài nào thì chỉ còn “Tất cả”; chủ đề trên URL vẫn hiện để thấy đang chọn gì", async () => {
    const empty: MetaResponse = { lastUpdated: "2026-12-06T22:00:00+07:00", groupsFollowed: 0, groups: [], topics: [], keywords: [] };
    const few: MetaResponse = { ...empty, topics: [{ value: "giao-thong", count: 2 }] };
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(empty)));
    setTestUrl("/search?category=lua-dao");
    const first = renderWithClient(<FilterBar />);
    await vi.waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalled());
    const group = () => screen.getByRole("radiogroup", { name: "Lọc theo chủ đề" });
    await vi.waitFor(() => expect(within(group()).getAllByRole("radio").map((r) => r.textContent)).toEqual(["Tất cả", "Lừa đảo"]));
    first.unmount();

    vi.stubGlobal("fetch", vi.fn(async () => Response.json(few)));
    setTestUrl("/search");
    renderWithClient(<FilterBar />);
    await vi.waitFor(() => expect(within(group()).getAllByRole("radio").map((r) => r.textContent)).toEqual(["Tất cả", "Giao thông"]));
  });
});
