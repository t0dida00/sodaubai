import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SITE } from "@/lib/site";
import { mockApi, renderWithClient } from "@/test/utils";
import PrivacyPage, { metadata as privacyMeta } from "@/app/(site)/(legal)/privacy/page";
import TermsPage, { metadata as termsMeta } from "@/app/(site)/(legal)/terms/page";

describe.each([
  {
    name: "Điều khoản",
    Page: TermsPage,
    meta: termsMeta,
    title: "Điều khoản sử dụng",
    sections: ["1. Sổ Đầu Bài làm gì", "2. Nội dung chỉ là cáo buộc", "4. Yêu cầu gỡ hoặc đính chính", "8. Liên hệ"],
  },
  {
    name: "Chính sách",
    Page: PrivacyPage,
    meta: privacyMeta,
    title: "Chính sách quyền riêng tư",
    sections: ["1. Dữ liệu từ bài đăng công khai", "6. Quyền của bạn", "8. Liên hệ"],
  },
])("Trang $name", ({ Page, meta, title, sections }) => {
  it("có tiêu đề, ngày cập nhật, các mục chính và email liên hệ", () => {
    mockApi();
    renderWithClient(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(`Cập nhật lần cuối: ${SITE.legalUpdatedAt}`)).toBeInTheDocument();
    for (const s of sections) expect(screen.getByRole("heading", { level: 2, name: s })).toBeInTheDocument();
    const emails = screen.getAllByRole("link", { name: SITE.contactEmail });
    expect(emails.length).toBeGreaterThan(0);
    emails.forEach((e) => expect(e).toHaveAttribute("href", `mailto:${SITE.contactEmail}`));
    expect(screen.getByRole("link", { name: /Về trang tra cứu/ })).toHaveAttribute("href", "/");
  });

  it("có tiêu đề tab riêng", () => {
    expect(meta.title).toBe(`${title} · Sổ Đầu Bài`);
  });
});

it("privacy policy says posts are shown as the original, without hiding names or blurring", () => {
  mockApi();
  renderWithClient(<PrivacyPage />);
  expect(
    screen.getByText(/hiển thị nguyên văn như bài gốc, kèm ảnh và video gốc.*không ẩn\s+tên và không làm mờ hình ảnh/),
  ).toBeInTheDocument();
  expect(screen.getByText("gỡ bản lưu khỏi Sổ Đầu Bài.")).toBeInTheDocument();
});

it("privacy policy says the poster's name is stored and shown with the post, and nothing else about them", () => {
  mockApi();
  renderWithClient(<PrivacyPage />);
  expect(screen.getByText("tên của người hoặc trang đã đăng bài, như hiển thị trên bài gốc.")).toBeInTheDocument();
  expect(
    screen.getByText(/Tên người hoặc trang đã đăng bài được hiển thị cùng bài.*không lưu ảnh đại diện\s+hay trang cá nhân/),
  ).toBeInTheDocument();
});

it("privacy policy says searches and post views are counted anonymously and deleted after 90 days", () => {
  mockApi();
  renderWithClient(<PrivacyPage />);
  expect(screen.getByText(/lưu riêng từ khóa và thời điểm tìm, không kèm địa chỉ IP, cookie/)).toBeInTheDocument();
  expect(screen.getByText(/Từ khóa tìm kiếm, số lượt bấm từ khóa và số lượt xem bài được xóa sau 90 ngày/)).toBeInTheDocument();
  expect(screen.getByText(/chỉ cộng thêm một lượt bấm cho từ khóa đó trong ngày/)).toBeInTheDocument();
  expect(screen.getByText(/chỉ cộng thêm một lượt xem cho bài đó trong ngày/)).toBeInTheDocument();
});
