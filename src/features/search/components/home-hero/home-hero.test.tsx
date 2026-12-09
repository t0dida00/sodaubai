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

  // Hot tags: the most used first (the count orders them but is not shown), opening the search on that topic
  const tags = screen.getByRole("heading", { name: "Tag nổi bật" }).parentElement!;
  const links = within(tags).getAllByRole("link");
  expect(links.length).toBeLessThanOrEqual(10);
  expect(links.every((a) => /^#\S/.test(a.textContent!) && !/\d/.test(a.textContent!))).toBe(true);
  expect(within(tags).getByRole("link", { name: "#Lừa đảo" })).toHaveAttribute("href", "/search?category=lua-dao&range=all");

  await user.type(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" }), "homestay{Enter}");
  expect(screen.getByRole("button", { name: "Tìm" })).toBeInTheDocument();
  expect(router.push).toHaveBeenLastCalledWith("/search?q=homestay", {
    scroll: true,
  });
});

it("without any post there are no keywords and no tags, only the search box and an empty state", async () => {
  mockMeta({});
  renderWithClient(<HomeHero />);
  expect(await screen.findByText(/Cập nhật lúc/)).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Đang hot" })).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Tag nổi bật" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Từ khóa tìm kiếm" })).toBeInTheDocument();
  // An empty site says so in a card, and offers the one useful action, instead of showing empty counts
  expect(screen.getByRole("heading", { name: /Chưa có bài viết nào/ })).toBeInTheDocument();
  expect(within(screen.getByRole("status")).getByRole("button", { name: /Đề xuất vụ việc/ })).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /Sơ đồ/ })).not.toBeInTheDocument();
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
  expect(within(tags).getAllByRole("link").map((a) => a.textContent)).toEqual(["#Giao thông", "#Lừa đảo"]);
  const keywords = screen.getByRole("heading", { name: "Đang hot" }).parentElement!;
  expect(within(keywords).getAllByRole("link").map((a) => a.textContent)).toEqual(["Spa"]);
});

it("on an empty site (never crawled) shows no update time", async () => {
  mockMeta({ lastUpdated: "" });
  renderWithClient(<HomeHero />);
  expect(await screen.findByRole("status")).toBeInTheDocument();
  expect(screen.queryByText(/Cập nhật lúc/)).not.toBeInTheDocument();
});

it("explains the site below the hero, with the legal links, even without any post", async () => {
  mockMeta({});
  renderWithClient(<HomeHero />);

  // The explaining sections do not depend on the posts
  for (const name of [/Bốn nhóm đối tượng/, /3 bước, không cần tài khoản/, /AI sắp xếp, con người quyết định/, /Đây là lời kể một phía/, /Giải đáp thắc mắc/]) {
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();
  }
  // The three steps a visitor takes, in order
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(
    expect.arrayContaining(["Gõ tên cần tra", "Lọc lại cho gọn", "Đọc và tự đánh giá"]),
  );
  // Says the posts are one-sided accusations, and points at the legal pages
  expect(screen.getByText("Đây là lời kể của người đăng, chưa phải kết luận")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Điều khoản sử dụng" })).toHaveAttribute("href", "/terms");
  expect(screen.getByRole("link", { name: "Chính sách quyền riêng tư" })).toHaveAttribute("href", "/privacy");
  // The subpages are reachable from the header and from the sections
  expect(screen.getAllByRole("link", { name: "Hướng dẫn" })[0]).toHaveAttribute("href", "/huong-dan");
  expect(screen.getByRole("link", { name: /Xem tất cả câu hỏi/ })).toHaveAttribute("href", "/faq");

  // Each question opens on its own (native details)
  const question = await screen.findByText("Tìm không ra thì sao?");
  expect(question.closest("details")).not.toHaveAttribute("open");
  await userEvent.click(question);
  expect(question.closest("details")).toHaveAttribute("open");
});

it("draws the groups as big dots and their topics as #tag dots, each opening the search", async () => {
  mockApi();
  const { container } = renderWithClient(<HomeHero />);

  // The group being followed is a named dot that searches for it
  const group = await screen.findByRole("link", { name: "Review Sài Gòn" });
  expect(group).toHaveAttribute("href", "/search?q=Review+S%C3%A0i+G%C3%B2n&range=all");
  // Its topics hang around it as "#tag" dots opening that topic
  const graph = group.closest("[data-graph]") as HTMLElement;
  expect(within(graph).getByRole("link", { name: "#Lừa đảo" })).toHaveAttribute(
    "href",
    "/search?category=lua-dao&range=all",
  );
  // The dust behind them is decoration only
  expect(container.querySelector("[data-graph] svg")!.querySelectorAll("circle").length).toBeGreaterThan(50);
});

it("falls back to sample sources when no group is followed, so the hero is never half empty", async () => {
  mockMeta({});
  const { container } = renderWithClient(<HomeHero />);
  expect(await screen.findByText(/Cập nhật lúc/)).toBeInTheDocument();

  // Sample dots are drawn but lead nowhere: those topics may have no post behind them
  const graph = container.querySelector("[data-graph]") as HTMLElement;
  expect(within(graph).getByText("Group review")).toBeInTheDocument();
  expect(within(graph).queryByRole("link")).not.toBeInTheDocument();
  expect(graph.querySelector("svg")!.querySelectorAll("circle").length).toBeGreaterThan(50);
});
