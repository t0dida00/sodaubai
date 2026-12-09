import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TrackedGroup } from "@/types/post";
import { TrackedGroups } from "./tracked-groups";

const GROUPS: TrackedGroup[] = [
  {
    id: "a",
    url: "https://example.com/groups/a",
    name: "Review Sài Gòn",
    logo: "/mock/groups/review-sai-gon.svg",
    members: 1_240_000,
    postCount: 12,
  },
  { id: "b", url: "https://example.com/groups/b", name: "Cư dân Thủ Đức", logo: null, members: 156_000, postCount: 4 },
];

describe("TrackedGroups", () => {
  it("hiện avatar và tên group (không có số bài, thành viên); bấm vào thì mở trang gốc của group", () => {
    render(<TrackedGroups groups={GROUPS} />);
    expect(screen.getByRole("heading", { name: "Đang theo dõi 2 group" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Các group đang theo dõi" });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAccessibleName("Review Sài Gòn, mở trang group trong tab mới");
    expect(links[0]).toHaveClass("flex-col", "items-center", "text-center");
    expect(screen.queryByText(/thành viên|bài/)).not.toBeInTheDocument();
    expect(links[0]).toHaveAttribute("href", "https://example.com/groups/a");
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
    const avatar = links[0].querySelector("img")!;
    expect(avatar).toHaveAttribute("src", "/mock/groups/review-sai-gon.svg");
    expect(avatar).toHaveAttribute("width", "56");
    expect(avatar).toHaveClass("rounded-full");
    // group without a logo: initials
    expect(links[1]).toHaveTextContent("TĐ");
  });

  it("shows a group without a link but does not make it clickable", () => {
    render(<TrackedGroups groups={[GROUPS[0], { ...GROUPS[1], url: "" }]} />);
    const list = screen.getByRole("list", { name: "Các group đang theo dõi" });
    expect(within(list).getAllByRole("link")).toHaveLength(1);
    expect(within(list).getByText("Cư dân Thủ Đức")).toBeInTheDocument();
    expect(within(list).queryByText(/Cư dân Thủ Đức, mở trang/)).not.toBeInTheDocument();
  });

  it("bản sao cho vòng lặp bị ẩn: trình đọc màn hình và phím Tab chỉ đi qua một lần", () => {
    const { container } = render(<TrackedGroups groups={GROUPS} />);
    const lists = container.querySelectorAll("ul");
    expect(lists).toHaveLength(2);
    expect(lists[1]).toHaveAttribute("aria-hidden", "true");
    expect(lists[1]).toHaveAttribute("inert");
    expect(lists[1]).toHaveClass("marquee-clone");
    // only 2 accessible links, not 4
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("không có nút tạm dừng", () => {
    render(<TrackedGroups groups={GROUPS} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("không có group thì không hiện gì", () => {
    const { container } = render(<TrackedGroups groups={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
