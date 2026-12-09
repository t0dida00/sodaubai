import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SuggestButton } from "./suggest-button";

describe("SuggestButton", () => {
  it("opens a dialog asking for the link, a note and an optional name and email; Hủy and Esc close it", async () => {
    const user = userEvent.setup();
    render(<SuggestButton />);
    await user.click(screen.getByRole("button", { name: "Đề xuất vụ việc" }));
    const dialog = screen.getByRole("dialog", { name: "Đề xuất vụ việc" });
    expect(within(dialog).getByLabelText("Link bài viết")).toHaveFocus();
    expect(within(dialog).getByLabelText(/Ghi chú/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Tên/)).not.toBeRequired();
    expect(within(dialog).getByLabelText(/Email/)).not.toBeRequired();
    await user.click(within(dialog).getByRole("button", { name: "Hủy" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Đề xuất vụ việc" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("needs a link, sends the form to /api/post-request and thanks the sender", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async () => Response.json({ ok: true }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<SuggestButton />);
    await user.click(screen.getByRole("button", { name: "Đề xuất vụ việc" }));
    const dialog = screen.getByRole("dialog");
    // The bots' trap: out of the tab order and hidden from screen readers
    const trap = dialog.querySelector('input[name="website"]');
    expect(trap).toHaveAttribute("tabindex", "-1");
    expect(trap?.closest('[aria-hidden="true"]')).not.toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Gửi" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Vui lòng dán đường link tới bài viết");
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText("Link bài viết"), "https://www.facebook.com/groups/a/posts/1");
    await user.type(within(dialog).getByLabelText(/Ghi chú/), "Shop lừa cọc");
    await user.click(within(dialog).getByRole("button", { name: "Gửi" }));
    const done = await within(dialog).findByRole("status");
    expect(done).toHaveTextContent("Đã gửi đề xuất");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/post-request");
    // The hidden trap field goes along, empty
    expect(JSON.parse(init.body as string)).toEqual({ website: "", url: "https://www.facebook.com/groups/a/posts/1", note: "Shop lừa cọc", name: "", email: "" });
    await user.click(within(done).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the server's refusal and keeps what was typed", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Email không hợp lệ" }, { status: 422 })));
    render(<SuggestButton />);
    await user.click(screen.getByRole("button", { name: "Đề xuất vụ việc" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Link bài viết"), "https://example.com/x");
    await user.type(within(dialog).getByLabelText(/Email/), "khong-phai-email");
    await user.click(within(dialog).getByRole("button", { name: "Gửi" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Email không hợp lệ");
    expect(within(dialog).getByLabelText("Link bài viết")).toHaveValue("https://example.com/x");
  });
});
