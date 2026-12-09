import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PostDetailView } from "@/features/posts/components/post-detail";
import { getPost } from "@/server/mock/query";

async function openPost(id: string) {
  render(<PostDetailView post={getPost(id)!} related={[]} />);
  return screen.findByLabelText(/ảnh và video$/);
}

const dialog = () => screen.getByRole("dialog");

describe("Xem ảnh và video", () => {
  it("bấm vào ảnh mở trình xem đúng ảnh, có bộ đếm và focus vào nút Đóng", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p1");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(within(grid).getByRole("button", { name: "Xem ảnh 2" }));
    expect(dialog()).toBeInTheDocument();
    expect(within(dialog()).getByText("2 / 3")).toBeInTheDocument();
    expect(within(dialog()).getByRole("img", { name: "Ảnh 2" })).toHaveAttribute("src", "/mock/image-2.svg");
    expect(within(dialog()).getByRole("button", { name: "Đóng" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("phóng to / thu nhỏ ảnh bằng nút hoặc bấm vào ảnh", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p1");
    await user.click(within(grid).getByRole("button", { name: "Xem ảnh 1" }));

    const zoomBtn = within(dialog()).getByRole("button", { name: "Phóng to" });
    await user.click(zoomBtn);
    expect(within(dialog()).getByRole("button", { name: "Thu nhỏ" })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog()).getByRole("img")).toHaveClass("cursor-zoom-out");

    await user.click(within(dialog()).getByRole("img"));
    expect(within(dialog()).getByRole("button", { name: "Phóng to" })).toHaveAttribute("aria-pressed", "false");

    // Switching images resets to fit-to-frame
    await user.click(within(dialog()).getByRole("button", { name: "Phóng to" }));
    await user.keyboard("{ArrowRight}");
    expect(within(dialog()).getByRole("button", { name: "Phóng to" })).toBeInTheDocument();
  });

  it("chuyển ảnh bằng nút và phím mũi tên, quay vòng ở hai đầu", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p1");
    await user.click(within(grid).getByRole("button", { name: "Xem ảnh 1" }));

    await user.click(within(dialog()).getByRole("button", { name: "Ảnh sau" }));
    expect(within(dialog()).getByText("2 / 3")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(within(dialog()).getByText("1 / 3")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(within(dialog()).getByText("3 / 3")).toBeInTheDocument();
    await user.click(within(dialog()).getByRole("button", { name: "Ảnh trước" }));
    expect(within(dialog()).getByText("2 / 3")).toBeInTheDocument();
  });

  it("đóng bằng Esc, nút Đóng hoặc bấm ra nền; trả focus về ô ảnh", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p1");
    const tile = within(grid).getByRole("button", { name: "Xem ảnh 1" });

    await user.click(tile);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(tile).toHaveFocus();
    expect(document.body.style.overflow).toBe("");

    await user.click(tile);
    await user.click(within(dialog()).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(tile);
    await user.click(dialog());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("video phát được: có điều khiển, tự phát, ảnh đại diện; không có nút phóng to", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p2");
    await user.click(within(grid).getByRole("button", { name: "Phát video" }));

    const video = dialog().querySelector("video")!;
    expect(video).toHaveAttribute("src", "/mock/video-1.webm");
    expect(video).toHaveAttribute("poster", "/mock/video-1-poster.svg");
    expect(video).toHaveAttribute("controls");
    expect(video.autoplay).toBe(true);
    expect(within(dialog()).queryByRole("button", { name: "Phóng to" })).not.toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(within(dialog()).getByRole("img", { name: "Ảnh 2" })).toBeInTheDocument();
  });

  it("ô +N mở trình xem tại ảnh thứ 5 và xem được cả ảnh bị ẩn", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p7");
    await user.click(within(grid).getByRole("button", { name: "Xem thêm 1 ảnh" }));
    expect(within(dialog()).getByText("5 / 6")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(within(dialog()).getByText("6 / 6")).toBeInTheDocument();
  });

  it("chỉ 1 ảnh thì không có nút chuyển ảnh", async () => {
    const user = userEvent.setup();
    const grid = await openPost("p5");
    await user.click(within(grid).getByRole("button", { name: "Xem ảnh 1" }));
    expect(within(dialog()).getByText("1 / 1")).toBeInTheDocument();
    expect(within(dialog()).queryByRole("button", { name: "Ảnh sau" })).not.toBeInTheDocument();
  });

  it("shows the source's image first and our stored copy when the source's address no longer works", async () => {
    const post = getPost("p1")!;
    const stored = "/api/media/0123456789abcdef0123456789abcdef.jpg";
    const media = [{ ...post.media[0], src: "https://cdn.example/expired.jpg", fallbackSrc: stored }, post.media[1]];
    render(<PostDetailView post={{ ...post, media }} related={[]} />);
    const tiles = within(screen.getByLabelText(/ảnh và video$/)).getAllByRole("button");
    const first = tiles[0].querySelector("img")!;
    expect(first).toHaveAttribute("src", "https://cdn.example/expired.jpg");
    fireEvent.error(first);
    expect(first).toHaveAttribute("src", stored);
    // An image without a stored copy keeps its address
    const second = tiles[1].querySelector("img")!;
    fireEvent.error(second);
    expect(second).toHaveAttribute("src", post.media[1].src);

    // The viewer follows the same rule
    await userEvent.setup().click(tiles[0]);
    const big = within(dialog()).getByRole("img", { name: "Ảnh 1" });
    expect(big).toHaveAttribute("src", "https://cdn.example/expired.jpg");
    fireEvent.error(big);
    expect(big).toHaveAttribute("src", stored);
  });

  it("shows every image whole, at its own proportions and the full width: nothing is cropped", () => {
    const post = getPost("p1")!;
    const sized = { ...post, media: post.media.map((m, i) => ({ ...m, width: 1200, height: i === 0 ? 800 : 1600 })) };
    const { unmount } = render(<PostDetailView post={sized} related={[]} />);
    const tiles = within(screen.getByLabelText(/ảnh và video$/)).getAllByRole("button");
    expect(tiles).toHaveLength(post.media.length);
    expect(tiles[0]).toHaveStyle({ aspectRatio: "1200 / 800" });
    expect(tiles[1]).toHaveStyle({ aspectRatio: "1200 / 1600" });
    for (const tile of tiles) {
      expect(tile).toHaveClass("w-full");
      expect(tile.querySelector("img")).toHaveClass("object-contain");
      expect(tile.querySelector("img")).not.toHaveClass("object-cover");
    }
    unmount();

    // No known size (as some crawled images): still whole, at the image's natural height
    const unsized = { ...post, media: [{ ...post.media[0], width: 0, height: 0 }] };
    render(<PostDetailView post={unsized} related={[]} />);
    expect(within(screen.getByLabelText("1 ảnh và video")).getByRole("button").style.aspectRatio).toBe("");
  });
});
