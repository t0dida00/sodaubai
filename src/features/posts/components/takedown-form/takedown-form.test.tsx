import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TakedownForm } from "./takedown-form";

describe("TakedownForm", () => {
  it("sends what was typed for the post, and thanks the person", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async () => Response.json({ ok: true }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<TakedownForm postId="p1" postTitle="Shop bị tố nhận cọc" />);
    expect(screen.getByText("Shop bị tố nhận cọc")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Họ tên"), "Nguyễn Văn A");
    await user.type(screen.getByLabelText("Email hoặc số điện thoại"), "a@example.com");
    await user.click(screen.getByLabelText("Tôi đại diện cho người hoặc tổ chức được nêu tên"));
    await user.type(screen.getByLabelText("Lý do"), "Thông tin trong bài không đúng");
    await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Đã gửi yêu cầu");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/takedown");
    expect(JSON.parse(init.body as string)).toEqual({
      postId: "p1",
      name: "Nguyễn Văn A",
      contact: "a@example.com",
      relation: "representative",
      reason: "Thông tin trong bài không đúng",
    });
  });

  it("shows the refusal next to the form and keeps what was typed", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Vui lòng cho biết lý do" }, { status: 422 })));
    render(<TakedownForm postId="p1" postTitle="T" />);
    await user.type(screen.getByLabelText("Họ tên"), "A");
    await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Vui lòng cho biết lý do");
    expect(screen.getByLabelText("Họ tên")).toHaveValue("A");
  });
});
