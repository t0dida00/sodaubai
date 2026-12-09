import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { AdminMediaItem } from "@/types/admin";
import { MediaList } from "./media-list";

const MEDIA: AdminMediaItem[] = [
  { id: "img1", type: "image", src: "/mock/image-1.svg", width: 1200, height: 800 },
  { id: "vid1", type: "video", src: "/mock/video-1.webm", poster: "/mock/video-1.svg", width: 1280, height: 720 },
];

describe("MediaList", () => {
  it("renders nothing without media", () => {
    const { container } = render(<MediaList media={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens a preview in the fullscreen viewer, where it can be zoomed, and closes it again", async () => {
    const user = userEvent.setup();
    render(<MediaList media={MEDIA} />);
    const list = screen.getByRole("list", { name: "Images and videos of the post" });
    expect(within(list).getByRole("button", { name: "Play video 2" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(within(list).getByRole("button", { name: "Enlarge image 1" }));
    const viewer = screen.getByRole("dialog");
    expect(viewer.querySelector("img")).toHaveAttribute("src", "/mock/image-1.svg");
    await user.click(within(viewer).getByRole("button", { name: "Zoom in" }));
    expect(within(viewer).getByRole("button", { name: "Zoom out" })).toBeInTheDocument();

    await user.click(within(viewer).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
