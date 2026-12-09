import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { router } from "@/test/navigation";
import { getMeta } from "@/server/mock/query";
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

it("trang chủ: logo, ô tìm lớn, Đang hot, tag nổi bật và thời điểm cập nhật", async () => {
  const user = userEvent.setup();
  mockApi();
  renderWithClient(<HomeHero />);

  expect(screen.getByRole("link", { name: /Sổ Đầu Bài/ })).toHaveAttribute("href", "/");
  expect(await screen.findByRole("heading", { name: "Đang theo dõi 5 group" })).toBeInTheDocument();
  expect(screen.getByText("Cập nhật lúc 22:00 ngày 06/12/2026.")).toBeInTheDocument();
  // Content block is vertically centered on screen
  expect(screen.getByRole("main")).toHaveClass("min-h-svh", "justify-center");
  // Title and chip rows are left-aligned
  for (const name of ["Đang hot", "Tag nổi bật", "Đang theo dõi 5 group"]) {
    expect(screen.getByRole("heading", { name })).not.toHaveClass("text-center");
  }

  // "Đang hot": the first kind of the posts' subjects, at most 5, as the API gives them
  const hot = getMeta().keywords;
  const keywords = screen.getByRole("heading", { name: "Đang hot" }).parentElement!;
  expect(within(keywords).getAllByRole("link").map((a) => a.textContent)).toEqual(hot);
  expect(hot.length).toBeGreaterThan(0);
  expect(hot.length).toBeLessThanOrEqual(5);
  expect(within(keywords).getByRole("link", { name: hot[0] })).toHaveAttribute("href", `/search?q=${encodeURIComponent(hot[0]).replaceAll("%20", "+")}&range=all`);
  // A click on a keyword is counted (keyword only)
  const fetchMock = vi.mocked(fetch);
  await user.click(within(keywords).getByRole("link", { name: hot[0] }));
  const click = fetchMock.mock.calls.find(([url]) => url === "/api/keyword-click");
  expect(click && JSON.parse((click[1] as RequestInit).body as string)).toEqual({ keyword: hot[0] });

  // Hot tags: the most used first, with their number of posts, opening the search on that topic
  const tags = screen.getByRole("heading", { name: "Tag nổi bật" }).parentElement!;
  const links = within(tags).getAllByRole("link");
  expect(links.length).toBeLessThanOrEqual(10);
  const counts = links.map((a) => Number(a.textContent!.match(/(\d+)$/)![1]));
  expect(counts).toEqual([...counts].sort((a, b) => b - a));
  expect(links[0].textContent).toMatch(/^#/);
  expect(within(tags).getByRole("link", { name: /^#Lừa đảo/ })).toHaveAttribute("href", "/search?category=lua-dao&range=all");

  await user.type(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" }), "homestay{Enter}");
  expect(screen.getByRole("button", { name: "Tìm" })).toBeInTheDocument();
  expect(router.push).toHaveBeenLastCalledWith("/search?q=homestay", {
    scroll: true,
  });
});

it("without any post there are no keywords and no tags, only the search box", async () => {
  mockMeta({});
  renderWithClient(<HomeHero />);
  expect(await screen.findByText(/Cập nhật lúc/)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Đang hot" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Tag nổi bật" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" })).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("Chưa có bài viết nào được đăng.");
});

it("shows the tags that have posts, the most used first, and the keywords the posts give", async () => {
  mockMeta({
    topics: [
      { value: "lua-dao", count: 1 },
      { value: "giao-thong", count: 3 },
    ],
    keywords: ["Spa"],
  });
  renderWithClient(<HomeHero />);
  const tags = (await screen.findByRole("heading", { name: "Tag nổi bật" })).parentElement!;
  expect(within(tags).getAllByRole("link").map((a) => a.textContent)).toEqual(["#Giao thông3", "#Lừa đảo1"]);
  const keywords = screen.getByRole("heading", { name: "Đang hot" }).parentElement!;
  expect(within(keywords).getAllByRole("link").map((a) => a.textContent)).toEqual(["Spa"]);
});

it("on an empty site (never crawled) shows no update time", async () => {
  mockMeta({ lastUpdated: "" });
  renderWithClient(<HomeHero />);
  expect(await screen.findByRole("status")).toBeInTheDocument();
  expect(screen.queryByText(/Cập nhật lúc/)).not.toBeInTheDocument();
});
