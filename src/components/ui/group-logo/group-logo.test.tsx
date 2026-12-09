import { render } from "@testing-library/react";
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
});
