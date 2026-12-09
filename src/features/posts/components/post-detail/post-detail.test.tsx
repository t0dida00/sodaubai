import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFilterStore } from "@/features/search/store/filter-store";
import { getPost, getRelatedPosts } from "@/server/mock/query";
import { PostDetailView } from "./post-detail";

// AI features are off by default (lib/features.ts); a test can switch them on
const features = vi.hoisted(() => ({ AI_ENABLED: false }));
vi.mock("@/lib/features", () => features);

/** The detail page receives server data via props — the test passes exactly what page.tsx would pass. */
function renderPost(id: string) {
  return render(<PostDetailView post={getPost(id)!} related={getRelatedPosts(id)} />);
}

describe("PostDetailView", () => {
  afterEach(() => {
    features.AI_ENABLED = false;
  });

  it("hiển thị đầy đủ thông tin bài p1", async () => {
    renderPost("p1");

    expect(
      await screen.findByRole("heading", {
        name: /Shop bị tố nhận cọc rồi chặn liên lạc/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Quay lại kết quả/ })).toHaveAttribute("href", "/search");

    // Labels
    expect(screen.queryByText(/Mức độ/)).not.toBeInTheDocument();
    expect(screen.queryByText(/0\.92/)).not.toBeInTheDocument();
    expect(screen.queryByText("Đã xác minh")).not.toBeInTheDocument();
    const titleCard = screen.getByRole("heading", { level: 1 }).parentElement!;
    expect(within(titleCard).getByText("#Lừa đảo")).toBeInTheDocument();

    // Info line at the top
    expect(screen.getByText("Quận 7, TP.HCM")).toBeInTheDocument();
    expect(screen.getByText("Shop mẫu A")).toBeInTheDocument();

    // Social-media-style post frame: group (this post was crawled without an author), time, original link
    const post = screen.getByRole("article");
    expect(within(post).getByText(/^Bài đăng/)).toHaveTextContent("Bài đăng trong Review Sài Gòn");
    expect(post).not.toHaveTextContent("ẩn danh");
    expect(within(post).getByText("21:40 · 06/12/2026")).toBeInTheDocument();
    // No avatar in the post header anymore
    const header = post.querySelector("header")!;
    expect(header.firstElementChild).toHaveTextContent(/^Bài đăng trong/);
    expect(header.querySelectorAll("svg")).toHaveLength(1); // only the arrow icon of "Bài gốc" remains
    expect(within(post).getByRole("link", { name: /Bài gốc/ })).toHaveAttribute("target", "_blank");
    expect(within(post).getByText(/Mình đặt cọc 500k/)).toBeInTheDocument();
    expect(within(post).queryByRole("button", { name: "Xem thêm" })).not.toBeInTheDocument();
    expect(within(post).getByLabelText("3 ảnh và video")).toBeInTheDocument();
    expect(within(post).getByRole("button", { name: "Xem ảnh 1" })).toBeInTheDocument();
    expect(within(post).getByRole("button", { name: "Xem ảnh 3" })).toBeInTheDocument();

    // No reaction, comment or share counts: only the note below the post
    expect(within(post).queryByLabelText(/cảm xúc|bình luận|lượt chia sẻ/)).not.toBeInTheDocument();
    expect(within(post).queryByText("Số liệu lúc lưu bài")).not.toBeInTheDocument();
    expect(
      within(post).getByText("Nội dung, ảnh và video được giữ nguyên như bài gốc."),
    ).toBeInTheDocument();

    // Right column: archive info only (AI is disabled, no confidence score anywhere)
    expect(screen.queryByRole("region", { name: "Tóm tắt của AI" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument();
    expect(screen.getByText("22:00 · 06/12/2026")).toBeInTheDocument();
    expect(screen.getByText("23:00 · 06/12/2026")).toBeInTheDocument();
    expect(screen.getByText("fb_7712093")).toBeInTheDocument();
    expect(screen.getByText("Còn")).toBeInTheDocument();
  });

  it("không hiện nhãn trạng thái; có video; không có 'Liên quan'", async () => {
    renderPost("p2");
    await screen.findByRole("heading", { name: /Clip xô xát/ });
    expect(screen.queryByText("Đã xác minh")).not.toBeInTheDocument();
    expect(screen.queryByText("Chưa xác minh")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Phát video" })).toBeInTheDocument();
    expect(screen.queryByText("Liên quan")).not.toBeInTheDocument();
  });

  it("nút Quay lại kết quả trở về đúng lần tìm gần nhất", async () => {
    useFilterStore.setState({ lastSearchHref: "/search?q=shop&range=all" });
    renderPost("p1");
    expect(screen.getByRole("link", { name: /Quay lại kết quả/ })).toHaveAttribute("href", "/search?q=shop&range=all");
  });

  it("bài gốc đã gỡ", async () => {
    renderPost("p6");
    await screen.findByRole("heading", { name: /Page bán vé concert/ });
    expect(screen.getByText("Đã gỡ")).toBeInTheDocument();
    expect(screen.queryByText("Đã có phản hồi")).not.toBeInTheDocument();
  });

  it("không có ảnh hay video thì không hiển thị khu vực ảnh", async () => {
    renderPost("p8");
    await screen.findByRole("heading", { name: /tiếng ồn công trình/ });
    expect(screen.queryByLabelText(/ảnh và video/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Xem ảnh|Phát video/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Hình ảnh và video/)).not.toBeInTheDocument();
    expect(screen.queryByText(/không có hình ảnh/)).not.toBeInTheDocument();
    // the note does not mention media either
    expect(screen.getByText("Nội dung được giữ nguyên như bài gốc.")).toBeInTheDocument();
    expect(screen.queryByText(/đã được ẩn|làm mờ/)).not.toBeInTheDocument();
  });

  it("bài dài được thu gọn, bấm Xem thêm / Thu gọn", async () => {
    const user = userEvent.setup();
    renderPost("p3");
    await screen.findByRole("heading", { name: /tính giá cao bất thường/ });
    expect(screen.queryByText(/Cập nhật: quán đã đăng bài đính chính/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xem thêm" }));
    expect(screen.getByText(/Cập nhật: quán đã đăng bài đính chính/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Thu gọn" })).toHaveAttribute("aria-expanded", "true");

    await user.click(screen.getByRole("button", { name: "Thu gọn" }));
    expect(screen.queryByText(/Cập nhật: quán đã đăng bài đính chính/)).not.toBeInTheDocument();
  });

  it("nhiều hơn 5 ảnh: hiện 5 ô, ô cuối có +N", async () => {
    renderPost("p7");
    const grid = await screen.findByLabelText("6 ảnh và video");
    expect(within(grid).getAllByRole("button")).toHaveLength(5);
    expect(within(grid).getByRole("button", { name: "Xem ảnh 4" })).toBeInTheDocument();
    expect(within(grid).getByRole("button", { name: "Xem thêm 1 ảnh" })).toHaveTextContent("+1");
  });

  it("names the poster in the post's header, as on the original", () => {
    renderPost("p2");
    const header = screen.getByRole("article").querySelector("header")!;
    expect(header.firstElementChild).toHaveTextContent(/^Trang mẫu B trong /);
    expect(header).not.toHaveTextContent("Bài đăng");
  });

  it("names a page once when the post is the page's own (author and channel are the same)", () => {
    const post = getPost("p1")!;
    render(<PostDetailView post={{ ...post, author: post.source.group }} related={[]} />);
    const header = screen.getByRole("article").querySelector("header")!;
    expect(header.firstElementChild!.firstElementChild).toHaveTextContent(/^Review Sài Gòn$/);
  });

  it("nền trắng không khung: các phần mở đầu bằng cùng một đường kẻ mảnh màu xám, tiêu đề phần cùng kiểu", async () => {
    const { container } = renderPost("p1");
    await screen.findByRole("article");
    // no more rounded bordered card
    expect(container.querySelector(".rounded-xl, .border.border-line.bg-white")).toBeNull();
    const titles = screen.getAllByRole("heading", { level: 2 });
    expect(titles.map((t) => t.textContent)).toEqual([
      "Thông tin lưu trữ",
      "Nguồn tham khảo",
      "Bài viết tương tự",
    ]);
    titles.forEach((t) => {
      expect(t).toHaveClass("border-t", "border-line");
      expect(t.className).toBe(titles[0].className);
    });
    // the original post frame also starts with a thin rule like other sections
    expect(screen.getByRole("article")).toHaveClass("border-t", "border-line");
    // post title uses a serif font
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("font-serif");
    // images are stacked at their own proportions, no fixed-height grid
    expect(screen.getByLabelText("3 ảnh và video")).not.toHaveClass("h-60");
  });

  it("shows the AI summary in the right column when AI is enabled, without a confidence score", () => {
    features.AI_ENABLED = true;
    renderPost("p1");
    const ai = screen.getByRole("region", { name: "Tóm tắt của AI" });
    expect(ai.closest("aside")).not.toBeNull();
    expect(within(ai).getByText("Loại: Lừa đảo.")).toBeInTheDocument();
    expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument();
  });

  it("tiêu đề bài là h1 (một h1 duy nhất trên trang)", () => {
    renderPost("p1");
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0]).toHaveTextContent(/^Shop bị tố nhận cọc/);
  });

  it("Nguồn tham khảo nằm giữa bài viết và Bài viết tương tự, hiện được nhiều link xếp dọc", () => {
    renderPost("p12");
    const aside = screen.getByRole("complementary");
    expect(within(aside).getAllByRole("heading").map((h) => h.textContent)).toEqual(["Thông tin lưu trữ"]);
    const post = screen.getByRole("article");
    const sources = screen.getByRole("region", { name: "Nguồn tham khảo" });
    const related = screen.getByRole("region", { name: "Bài viết tương tự" });
    // post → Nguồn tham khảo → Bài viết tương tự
    expect(post.compareDocumentPosition(sources) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sources.compareDocumentPosition(related) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const block = screen.getByRole("heading", { name: "Nguồn tham khảo" }).parentElement!;
    const links = within(block).getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveTextContent("Trung tâm ngoại ngữ đóng cửa đột ngột");
    expect(links[0]).toHaveTextContent("Báo mẫu Tin Nhanh, 06/12/2026");
    expect(links[0]).toHaveAttribute("href", "https://example.com/bao-mau-tin-nhanh/trung-tam-ngoai-ngu-dong-cua");
    expect(links[0]).toHaveAttribute("target", "_blank");
    // editor-picked press sources: no nofollow
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("chưa có link xác minh thì vẫn hiện khối, kèm câu báo chưa có", () => {
    renderPost("p5");
    const block = screen.getByRole("heading", { name: "Nguồn tham khảo" }).parentElement!;
    expect(within(block).getByText("Chưa có bài báo nào xác minh sự việc này.")).toBeInTheDocument();
    expect(within(block).queryByRole("link")).not.toBeInTheDocument();
  });

  it("bài viết tương tự: cùng chip trước, mỗi bài link sang trang chi tiết", () => {
    renderPost("p1");
    const block = screen.getByRole("heading", { name: "Bài viết tương tự" }).closest("section")!;
    const items = within(block).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    const expected = getRelatedPosts("p1");
    items.forEach((li, i) => {
      expect(within(li).getByRole("link")).toHaveAttribute("href", `/posts/${expected[i].id}`);
      expect(li).toHaveTextContent(expected[i].source.group);
    });
    // never suggests the post currently being viewed
    expect(within(block).queryByRole("link", { name: /Shop bị tố nhận cọc/ })).not.toBeInTheDocument();
    // same-chip posts: share at least one tag with the current post
    expect(items[0]).toHaveTextContent(/#Lừa đảo|#Mua bán online/);
  });
});
