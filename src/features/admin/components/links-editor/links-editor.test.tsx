import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { saveLinks } from "@/features/admin/actions";
import { LinksEditor } from "./links-editor";

vi.mock("@/features/admin/actions", () => ({ saveLinks: vi.fn(async () => ({ error: "Link 1 needs a publication date" })) }));

describe("LinksEditor", () => {
  it("adds a link and saves every row, showing the backend's error", async () => {
    const user = userEvent.setup();
    render(<LinksEditor postId="d1" links={[]} />);
    expect(screen.getByText(/No article has verified/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save news sources" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add link" }));
    await user.type(screen.getByLabelText("Article title 1"), "Bài A");
    await user.type(screen.getByLabelText("Publisher 1"), "Báo B");
    await user.type(screen.getByLabelText("Article address 1"), "https://b.vn/a");
    await user.click(screen.getByRole("button", { name: "Save news sources" }));

    expect(saveLinks).toHaveBeenCalledWith("d1", [{ title: "Bài A", publisher: "Báo B", url: "https://b.vn/a", date: "" }]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Link 1 needs a publication date");
  });

  it("starts from the saved links, in Vietnam dates", () => {
    render(
      <LinksEditor
        postId="d1"
        links={[{ title: "Bài A", publisher: "Báo B", url: "https://b.vn/a", publishedAt: "2026-12-04T20:00:00Z" }]}
      />,
    );
    expect(screen.getByLabelText("Article date 1")).toHaveValue("2026-12-05");
  });
});
