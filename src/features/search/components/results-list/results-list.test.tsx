import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { setTestUrl } from "@/test/navigation";
import { mockApi, mockApiFailure, renderWithClient } from "@/test/utils";
import { ResultsList } from "./results-list";

const results = () => within(screen.getByRole("list", { name: "Kết quả tìm kiếm" })).getAllByRole("listitem");

describe("ResultsList", () => {
  it("mặc định: 28 bài trong 7 ngày qua, trang 1 hiện 10 bài, có link sang trang chi tiết", async () => {
    mockApi();
    setTestUrl("/search");
    renderWithClient(<ResultsList />);
    expect(await screen.findByText("28 bài, 7 ngày qua, mới nhất trước.")).toBeInTheDocument();
    // "Đang xem…" lives in the pagination bar, no longer in the summary line at the top
    const nav = screen.getByRole("navigation", { name: "Phân trang" });
    expect(within(nav).getByText("Đang xem 1–10, trang 1/3.")).toBeInTheDocument();
    expect(screen.getAllByText(/Đang xem/)).toHaveLength(1);
    expect(results()).toHaveLength(10);
    const first = results()[1];
    expect(within(first).getByRole("link", { name: /Shop bị tố nhận cọc/ })).toHaveAttribute("href", "/posts/p1");
    expect(within(first).getByText("Review Sài Gòn")).toBeInTheDocument();
    expect(within(first).getByText("06/12/2026")).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: "Bài gốc" })).toHaveAttribute("target", "_blank");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("mỗi bài cùng một cấu trúc: nguồn → tiêu đề → đối tượng và tag; đúng ngữ nghĩa cho SEO", async () => {
    mockApi();
    setTestUrl("/search?range=all");
    renderWithClient(<ResultsList />);
    await screen.findByText(/38 bài/);
    expect(screen.getByRole("heading", { level: 1, name: "Kết quả tìm kiếm" })).toBeInTheDocument();

    const items = results();
    for (const li of items) {
      const article = within(li).getByRole("article");
      // the post title is an h2, which also names the <article>
      const h2 = within(article).getByRole("heading", { level: 2 });
      expect(article).toHaveAccessibleName(h2.textContent!);
      expect(within(h2).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^\/posts\/p\d+$/));
      expect(article.querySelector("time")).toHaveAttribute("dateTime");
      // link to social media: user content, doesn't pass page authority
      expect(within(article).getByRole("link", { name: "Bài gốc" })).toHaveAttribute(
        "rel",
        "ugc nofollow noopener noreferrer",
      );
    }

    // post with a subject: name only, no type in parentheses anymore
    const first = items[0];
    expect(within(first).getByText("Shop mẫu F")).toBeInTheDocument();
    expect(first).not.toHaveTextContent("(shop điện thoại)");
    expect(first).not.toHaveTextContent(/\(/);
    // source group avatar, same set as the group strip on the home page
    expect(first.querySelector("img")).toHaveAttribute("src", "/mock/groups/review-sai-gon.svg");
  });

  it("tô từ khóa ở cả tiêu đề, khu vực và nhóm, không phân biệt dấu", async () => {
    mockApi();
    setTestUrl("/search?q=ninh+kieu&range=all");
    const { container } = renderWithClient(<ResultsList />);
    expect(
      await screen.findByText("1 bài cho “ninh kieu”, mọi thời gian, khớp nguyên cụm từ trước, rồi mới nhất trước."),
    ).toBeInTheDocument();
    // "Ninh Kiều" is in the post's location
    expect([...container.querySelectorAll("mark")].map((m) => m.textContent)).toEqual(["Ninh Kiều"]);
    expect(container.querySelector("mark")!.parentElement).toHaveTextContent("Ninh Kiều, Cần Thơ");
    // only 1 page means no pagination
    expect(screen.queryByRole("navigation", { name: "Phân trang" })).not.toBeInTheDocument();
  });

  it("không còn cột bên phải: kể cả khi tìm đúng tên shop, kết quả rộng hết khung", async () => {
    mockApi();
    setTestUrl("/search?q=shop+mau+a&range=all");
    const { container } = renderWithClient(<ResultsList />);
    await screen.findByText(/1 bài cho “shop mau a”/);
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.queryByText("bài đăng nhắc tới")).not.toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveClass("grid");
    expect(container.firstElementChild).toHaveClass("mx-auto", "w-full", "max-w-[1200px]");
  });

  it("không có kết quả: gợi ý mở rộng thời gian và chủ đề", async () => {
    mockApi();
    setTestUrl("/search?q=xyz&category=thu-cung&page=2");
    renderWithClient(<ResultsList />);
    expect(await screen.findByText("Chưa có bài nào cho “xyz” trong bộ lọc này")).toBeInTheDocument();
    // the broaden-search suggestion goes back to page 1
    expect(screen.getByRole("link", { name: "Tìm trong mọi thời gian" })).toHaveAttribute(
      "href",
      "/search?q=xyz&category=thu-cung&range=all",
    );
    expect(screen.getByRole("link", { name: "Tìm ở mọi chủ đề" })).toHaveAttribute("href", "/search?q=xyz");
  });

  it("lỗi máy chủ: hiện lỗi và thử lại được", async () => {
    const user = userEvent.setup();
    mockApiFailure();
    setTestUrl("/search");
    renderWithClient(<ResultsList />);
    expect(await screen.findByText("Không tải được kết quả")).toBeInTheDocument();
    mockApi();
    await user.click(screen.getByRole("button", { name: /Thử lại/ }));
    expect(await screen.findByText(/28 bài/)).toBeInTheDocument();
  });

  it("có số thứ tự, nối tiếp giữa các trang", async () => {
    mockApi();
    setTestUrl("/search?page=2");
    renderWithClient(<ResultsList />);
    const nav = await screen.findByRole("navigation", { name: "Phân trang" });
    expect(within(nav).getByText("Đang xem 11–20, trang 2/3.")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Kết quả tìm kiếm" });
    expect(list).toHaveAttribute("start", "11");
    const items = results();
    expect(items.map((li) => li.firstElementChild!.textContent)).toEqual(
      Array.from({ length: 10 }, (_, i) => `${i + 11}.`),
    );
    // visible number hidden from screen readers, <ol start> already numbers items
    expect(items[0].firstElementChild).toHaveAttribute("aria-hidden");
  });

  it("phân trang mỗi 10 bài: trang hiện tại, trang trước/sau, giữ bộ lọc", async () => {
    mockApi();
    setTestUrl("/search?range=all&sort=oldest");
    renderWithClient(<ResultsList />);
    const nav = await screen.findByRole("navigation", { name: "Phân trang" });
    expect(screen.getByText("38 bài, mọi thời gian, cũ nhất trước.")).toBeInTheDocument();
    expect(within(nav).getByText("Đang xem 1–10, trang 1/4.")).toBeInTheDocument();
    const n = within(nav);
    expect(n.getByText("1")).toHaveAttribute("aria-current", "page");
    expect(n.getByRole("link", { name: "Trang 2" })).toHaveAttribute("href", "/search?range=all&sort=oldest&page=2");
    expect(n.getByRole("link", { name: "Trang 4" })).toHaveAttribute("href", "/search?range=all&sort=oldest&page=4");
    expect(n.queryByRole("link", { name: /Trang trước/ })).not.toBeInTheDocument();
    expect(n.getByText(/Trang trước/).closest("[aria-disabled]")).toBeInTheDocument();
    expect(n.getByRole("link", { name: /Trang sau/ })).toHaveAttribute("href", "/search?range=all&sort=oldest&page=2");
  });

  it("trang cuối: còn 8 bài, có Trang trước, không có Trang sau", async () => {
    mockApi();
    setTestUrl("/search?range=all&page=4");
    renderWithClient(<ResultsList />);
    const nav = await screen.findByRole("navigation", { name: "Phân trang" });
    expect(results()).toHaveLength(8);
    expect(results()[0].firstElementChild).toHaveTextContent("31.");
    // the page before page 2 is page 1: clean URL, no page=1
    expect(within(nav).getByRole("link", { name: /Trang trước/ })).toHaveAttribute("href", "/search?range=all&page=3");
    expect(within(nav).queryByRole("link", { name: /Trang sau/ })).not.toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Trang 1" })).toHaveAttribute("href", "/search?range=all");
  });
});
