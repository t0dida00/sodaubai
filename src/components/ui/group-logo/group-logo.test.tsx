import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GroupLogo, initials } from "./group-logo";

describe("GroupLogo", () => {
  it("chữ viết tắt lấy từ hai từ cuối", () => {
    expect(initials("Cư dân Thủ Đức")).toBe("TĐ");
    expect(initials("Review Đà Nẵng")).toBe("ĐN");
    expect(initials("Hóng")).toBe("H");
  });

  it("có logo thì dùng ảnh, ảnh trang trí (alt rỗng) vì tên đã nằm cạnh", () => {
    const { container } = render(<GroupLogo group={{ name: "A B", logo: "/x.svg" }} />);
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("không có ảnh nào thì vẽ chữ viết tắt", () => {
    const { container } = render(<GroupLogo group={{ name: "Cư dân Thủ Đức", logo: null }} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("TĐ");
  });

  it("ảnh ở nền tảng hỏng thì chuyển sang bản lưu của chúng tôi", () => {
    const { container } = render(<GroupLogo group={{ name: "A B", logo: "https://fb.example/a.jpg", fallbackLogo: "/api/media/k1" }} />);
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://fb.example/a.jpg");
    fireEvent.error(img);
    expect(container.querySelector("img")).toHaveAttribute("src", "/api/media/k1");
  });

  it("chỉ có bản lưu (địa chỉ gốc trống) thì dùng luôn bản lưu", () => {
    const { container } = render(<GroupLogo group={{ name: "A B", logo: null, fallbackLogo: "/api/media/k2" }} />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/api/media/k2");
  });
});
