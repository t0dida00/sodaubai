import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_DEBOUNCE_MS } from "@/lib/search-params";
import { useFilterStore } from "@/features/search/store/filter-store";
import { currentTestUrl, router, setTestUrl } from "@/test/navigation";
import { SearchBox } from "./search-box";
import { SearchBoxForQuery } from "./search-box-for-query";
import { SearchSync } from "@/features/search/components/search-sync";

const input = () => screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" });

describe("SearchBox — trang chủ (ô lớn)", () => {
  it("có nút Tìm; Enter hoặc bấm Tìm thì mở trang kết quả", async () => {
    const user = userEvent.setup();
    render(<SearchBox size="hero" />);
    await user.type(input(), "cầu giấy{Enter}");
    expect(router.push).toHaveBeenLastCalledWith("/search?q=c%E1%BA%A7u+gi%E1%BA%A5y", { scroll: true });

    await user.clear(input());
    await user.type(input(), "shop");
    await user.click(screen.getByRole("button", { name: "Tìm" }));
    expect(router.push).toHaveBeenLastCalledWith("/search?q=shop", {
      scroll: true,
    });
  });
});

describe("SearchBox — ô nhỏ", () => {
  it("không có nút Tìm", () => {
    render(<SearchBox />);
    expect(screen.queryByRole("button", { name: "Tìm" })).not.toBeInTheDocument();
  });

  it("ở trang chi tiết/pháp lý: gõ không tự chuyển trang, Enter mới mở kết quả", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<SearchBox />);
    await user.type(input(), "shop");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 3));
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(router.push).toHaveBeenCalledWith("/search?q=shop", {
      scroll: true,
    });
    vi.useRealTimers();
  });

  it("dấu X chỉ hiện khi có chữ, bấm thì xóa và focus lại ô; Esc cũng xóa", async () => {
    const user = userEvent.setup();
    render(<SearchBox />);
    expect(screen.queryByRole("button", { name: "Xóa nội dung tìm kiếm" })).not.toBeInTheDocument();
    await user.type(input(), "abc");
    await user.click(screen.getByRole("button", { name: "Xóa nội dung tìm kiếm" }));
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
    await user.type(input(), "xyz{Escape}");
    expect(input()).toHaveValue("");
  });

  it("là vùng tìm kiếm của trang (role=search)", () => {
    render(<SearchBox />);
    expect(screen.getByRole("search", { name: "Tìm drama" })).toBeInTheDocument();
  });
});

describe("SearchBox — trang kết quả: tìm khi gõ (debounce)", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  const setup = (url: string) => {
    setTestUrl(url);
    render(
      <>
        <SearchSync />
        <SearchBoxForQuery />
      </>,
    );
    return userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  };

  it("mở trang có sẵn từ khóa thì không tự tìm lại", () => {
    setup("/search?q=shop&category=lua-dao");
    expect(input()).toHaveValue("shop");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 3));
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("gõ liên tục chỉ tìm 1 lần, sau khi ngừng gõ; giữ bộ lọc và không chồng lịch sử", async () => {
    const user = setup("/search?category=lua-dao&range=all");
    await user.type(input(), "nhan coc");
    // No search before the debounce delay elapses
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 50));
    expect(router.replace).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(50));
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(currentTestUrl()).toBe("/search?q=nhan+coc&category=lua-dao&range=all");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("Enter tìm ngay, không chờ và không tìm thêm lần nữa", async () => {
    const user = setup("/search");
    await user.type(input(), "da lat{Enter}");
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(currentTestUrl()).toBe("/search?q=da+lat");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS * 3));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("đổi từ khóa khi đang ở trang 2 thì quay về trang 1", async () => {
    const user = setup("/search?q=shop&range=all&page=2");
    await user.type(input(), " mau");
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(currentTestUrl()).toBe("/search?q=shop+mau&range=all");
  });

  it("xóa hết chữ thì bỏ từ khóa khỏi kết quả", async () => {
    const user = setup("/search?q=shop");
    await user.click(screen.getByRole("button", { name: "Xóa nội dung tìm kiếm" }));
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));
    expect(currentTestUrl()).toBe("/search");
    expect(useFilterStore.getState().draft).toBe("");
  });
});
