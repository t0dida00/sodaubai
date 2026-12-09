import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { SITE } from "@/lib/site";
import { SiteFooter } from "./site-footer";

it("chân trang có lưu ý nội dung, link Điều khoản, Chính sách và Yêu cầu gỡ bài", () => {
  render(<SiteFooter />);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByText(/không tra cứu cá nhân/)).toBeInTheDocument();
  expect(within(footer).getByText(/chỉ là cáo buộc\.$/)).toBeInTheDocument();

  const nav = within(footer).getByRole("navigation", {
    name: "Thông tin pháp lý",
  });
  expect(within(nav).getByRole("link", { name: "Điều khoản sử dụng" })).toHaveAttribute("href", "/terms");
  expect(within(nav).getByRole("link", { name: "Chính sách quyền riêng tư" })).toHaveAttribute("href", "/privacy");
  const takedown = within(nav).getByRole("link", { name: "Yêu cầu gỡ bài" });
  expect(takedown.getAttribute("href")).toMatch(new RegExp(`^mailto:${SITE.contactEmail}\\?subject=`));
  expect(decodeURIComponent(takedown.getAttribute("href")!)).toContain("Yêu cầu gỡ hoặc đính chính bài");

  expect(within(footer).getByText("© 2026 Sổ Đầu Bài")).toBeInTheDocument();
});
