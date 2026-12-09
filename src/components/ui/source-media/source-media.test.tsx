import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SourceImage, SourceVideo } from "./source-media";

const SOURCE = "https://cdn.example/photo.jpg";
const STORED = "/api/media/0123456789abcdef0123456789abcdef.jpg";

describe("SourceImage", () => {
  it("shows the source's file first and our stored copy once the source fails", () => {
    render(<SourceImage src={SOURCE} fallbackSrc={STORED} alt="Ảnh 1" />);
    const img = screen.getByRole("img", { name: "Ảnh 1" });
    expect(img).toHaveAttribute("src", SOURCE);

    fireEvent.error(img);
    expect(img).toHaveAttribute("src", STORED);
    // The copy failing too changes nothing: there is no third address, and no loop
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", STORED);
  });

  it("keeps the source's address when there is no stored copy", () => {
    render(<SourceImage src={SOURCE} alt="Ảnh 1" />);
    const img = screen.getByRole("img", { name: "Ảnh 1" });
    fireEvent.error(img);
    expect(img).toHaveAttribute("src", SOURCE);
  });

  it("starts again from the source when it is given another image", () => {
    const { rerender } = render(<SourceImage src={SOURCE} fallbackSrc={STORED} alt="Ảnh" />);
    fireEvent.error(screen.getByRole("img"));
    rerender(<SourceImage src="https://cdn.example/other.jpg" fallbackSrc="/api/media/other.jpg" alt="Ảnh" />);
    expect(screen.getByRole("img")).toHaveAttribute("src", "https://cdn.example/other.jpg");
  });

  it("switches at once when the image had already failed before React attached", () => {
    // Server-rendered markup: the browser has finished with the image (complete) and it has no pixels
    const complete = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "complete");
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, get: () => true });
    try {
      render(<SourceImage src={SOURCE} fallbackSrc={STORED} alt="Ảnh 1" />);
      expect(screen.getByRole("img")).toHaveAttribute("src", STORED);
    } finally {
      if (complete) Object.defineProperty(HTMLImageElement.prototype, "complete", complete);
    }
  });
});

describe("SourceVideo", () => {
  it("plays the source's file first and our stored copy once the source fails", () => {
    render(<SourceVideo src="https://cdn.example/clip.mp4" fallbackSrc="/api/media/clip.mp4" aria-label="Video" />);
    const video = screen.getByLabelText("Video");
    expect(video).toHaveAttribute("src", "https://cdn.example/clip.mp4");
    fireEvent.error(video);
    expect(video).toHaveAttribute("src", "/api/media/clip.mp4");
  });
});
