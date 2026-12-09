import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { router } from "@/test/navigation";
import { mockApi, renderWithClient } from "@/test/utils";
import type { MetaResponse } from "@/types/post";
import { HomeHero } from "./home-hero";

/** /api/meta answering a given body: a site with other posts than the mock, or none. */
function mockMeta(meta: Partial<MetaResponse>) {
  const body: MetaResponse = {
    lastUpdated: "2026-12-06T22:00:00+07:00",
    groupsFollowed: 0,
    groups: [],
    topics: [],
    keywords: [],
    ...meta,
  };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body)));
}

it("trang chủ: logo, ô tìm lớn, gợi ý tìm kiếm, chủ đề và thời điểm cập nhật", async () => {
  const user = userEvent.setup();
  mockApi();
  renderWithClient(<HomeHero />);

  expect(screen.getByRole("link", { name: /Sổ Đầu Bài/ })).toHaveAttribute("href", "/");
  expect(await screen.findByRole("heading", { name: "Đang theo dõi 5 group" })).toBeInTheDocument();
  expect(screen.getByText("Cập nhật lúc 22:00 ngày 06/12/2026.")).toBeInTheDocument();
  // Content block is vertically centered on screen
  expect(screen.getByRole("main")).toHaveClass("min-h-svh", "justify-center");
  // Title and chip rows are left-aligned
  for (const name of ["Đang được nhắc đến", "Xem theo chủ đề", "Đang theo dõi 5 group"]) {
    expect(screen.getByRole("heading", { name })).not.toHaveClass("text-center");
  }

  // Keywords come from the posts (the places and subjects most posts are about), at most 5
  const keywords = screen.getByRole("heading", { name: "Đang được nhắc đến" }).parentElement!;
  expect(within(keywords).getAllByRole("link")).toHaveLength(5);
  expect(within(keywords).getByRole("link", { name: "Quận 7, TP.HCM" })).toHaveAttribute(
    "href",
    "/search?q=Qu%E1%BA%ADn+7%2C+TP.HCM&range=all",
  );
  expect(screen.queryByText("Mọi người đang tìm")).not.toBeInTheDocument();
  // A click on a keyword is counted (keyword only)
  const fetchMock = vi.mocked(fetch);
  await user.click(within(keywords).getByRole("link", { name: "Quận 7, TP.HCM" }));
  const click = fetchMock.mock.calls.find(([url]) => url === "/api/keyword-click");
  expect(click && JSON.parse((click[1] as RequestInit).body as string)).toEqual({ keyword: "Quận 7, TP.HCM" });

  const topics = screen.getByRole("heading", {
    name: "Xem theo chủ đề",
  }).parentElement!;
  expect(within(topics).getByRole("link", { name: "Lừa đảo" })).toHaveAttribute(
    "href",
    "/search?category=lua-dao&range=all",
  );

  await user.type(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" }), "homestay{Enter}");
  expect(screen.getByRole("button", { name: "Tìm" })).toBeInTheDocument();
  expect(router.push).toHaveBeenLastCalledWith("/search?q=homestay", {
    scroll: true,
  });
});

it("bấm Tất cả chủ đề mở danh sách tại chỗ, nối tiếp sau Du lịch; nút Thu gọn ở cuối", async () => {
  const user = userEvent.setup();
  mockApi();
  renderWithClient(<HomeHero />);

  const opener = await screen.findByRole("button", { name: "Tất cả chủ đề (25)" });
  expect(opener).toHaveAttribute("aria-expanded", "false");
  const list = document.getElementById(opener.getAttribute("aria-controls")!)!;
  expect(within(list).getAllByRole("link")).toHaveLength(8);

  await user.click(opener);
  expect(router.push).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /Tất cả chủ đề/ })).not.toBeInTheDocument();

  // Same list: "Lưu trú" comes right after "Du lịch", "Thu gọn" is the last item and receives focus
  const items = within(list).getAllByRole("listitem");
  expect(items).toHaveLength(26);
  expect(items.map((li) => li.textContent).slice(6, 10)).toEqual(["Ẩm thực", "Du lịch", "Lưu trú", "Sự kiện"]);
  expect(items[24]).toHaveTextContent("Gia đình");
  const closer = within(items[25]).getByRole("button", { name: "Thu gọn" });
  expect(closer).toHaveAttribute("aria-expanded", "true");
  expect(closer).toHaveFocus();
  expect(items[8]).toHaveClass("topic-enter");
  expect(within(list).getByRole("link", { name: "Gia đình" })).toHaveAttribute(
    "href",
    "/search?category=gia-dinh&range=all",
  );

  await user.click(closer);
  expect(within(list).getAllByRole("link")).toHaveLength(8);
  expect(screen.getByRole("button", { name: "Tất cả chủ đề (25)" })).toHaveFocus();
});

it("without any post there are no keywords and no topics, only the search box", async () => {
  mockMeta({});
  renderWithClient(<HomeHero />);
  expect(await screen.findByText(/Cập nhật lúc/)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Đang được nhắc đến" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Xem theo chủ đề" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" })).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Chưa có bài viết nào được đăng.");
});

it("shows only the topics that have posts, and the keywords the posts give; nothing to expand with few topics", async () => {
  mockMeta({
    topics: [
      { value: "lua-dao", count: 3 },
      { value: "giao-thong", count: 1 },
    ],
    keywords: ["Hà Nội 360"],
  });
  renderWithClient(<HomeHero />);
  const topics = (await screen.findByRole("heading", { name: "Xem theo chủ đề" })).parentElement!;
  expect(within(topics).getAllByRole("link").map((a) => a.textContent)).toEqual(["Lừa đảo", "Giao thông"]);
  expect(screen.queryByRole("button", { name: /Tất cả chủ đề/ })).not.toBeInTheDocument();
  const keywords = screen.getByRole("heading", { name: "Đang được nhắc đến" }).parentElement!;
  expect(within(keywords).getAllByRole("link").map((a) => a.textContent)).toEqual(["Hà Nội 360"]);
});

it("on an empty site (never crawled) shows no update time", async () => {
  mockMeta({ lastUpdated: "" });
  renderWithClient(<HomeHero />);
  expect(await screen.findByRole("status")).toBeInTheDocument();
  expect(screen.queryByText(/Cập nhật lúc/)).not.toBeInTheDocument();
});
