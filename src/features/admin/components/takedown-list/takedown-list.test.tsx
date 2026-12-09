import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { setTakedownStatus } from "@/features/admin/actions";
import type { TakedownList, TakedownRequest } from "@/types/admin";
import { TakedownListView } from "./takedown-list";

vi.mock("@/features/admin/actions", () => ({
  setTakedownStatus: vi.fn(async () => ({ doneAt: 1 })),
  changeState: vi.fn(async () => ({ doneAt: 1 })),
}));

const request = (over: Partial<TakedownRequest> = {}): TakedownRequest => ({
  id: 3,
  postId: "p1",
  postTitle: "Shop bị tố nhận cọc",
  postState: "published",
  name: "Nguyễn Văn A",
  contact: "a@example.com",
  relation: "named",
  reason: "False information",
  status: "open",
  note: "",
  createdAt: "2026-12-08T09:00:00+07:00",
  handledAt: null,
  handledBy: "",
  ...over,
});
const list = (items: TakedownRequest[]): TakedownList => ({ items, counts: { open: items.length, done: 4, dismissed: 0 } });

describe("TakedownListView", () => {
  beforeEach(() => {
    vi.mocked(setTakedownStatus).mockClear();
  });

  it("lists the requests with their post, requester and reason, and tabs by status with counts", () => {
    render(<TakedownListView data={list([request()])} status="open" />);
    const tabs = screen.getByRole("navigation", { name: "Request status" });
    expect(within(tabs).getAllByRole("link").map((a) => a.textContent)).toEqual(["Open1", "Done4", "Dismissed0"]);
    expect(within(tabs).getByRole("link", { name: /Done/ })).toHaveAttribute("href", "/admin/takedowns?status=done");
    const row = screen.getAllByRole("row")[1];
    expect(within(row).getByRole("link", { name: "Shop bị tố nhận cọc" })).toHaveAttribute("href", "/admin/posts/p1");
    expect(row).toHaveTextContent("Published");
    expect(row).toHaveTextContent("Nguyễn Văn A");
    expect(row).toHaveTextContent("Named in the post");
    expect(row).toHaveTextContent("False information");
  });

  it("opens a decision with the post's take-down action, records the outcome with a note and confirms it", async () => {
    const user = userEvent.setup();
    render(<TakedownListView data={list([request()])} status="open" />);
    await user.click(screen.getByRole("button", { name: "Handle" }));
    expect(screen.getByRole("button", { name: "Deny" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Note (optional)"), "Đã gỡ, đã báo qua email");
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(setTakedownStatus).toHaveBeenCalledWith(3, "done", "Đã gỡ, đã báo qua email");
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Request moved to “Done”");
    expect(screen.queryByLabelText("Note (optional)")).not.toBeInTheDocument();
  });

  it("shows the backend's error inline and keeps the decision open", async () => {
    vi.mocked(setTakedownStatus).mockResolvedValueOnce({ error: "Request not found" });
    const user = userEvent.setup();
    render(<TakedownListView data={list([request({ postState: "removed" })])} status="open" />);
    await user.click(screen.getByRole("button", { name: "Handle" }));
    // Already taken down: no take-down action
    expect(screen.queryByRole("button", { name: "Deny" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Request not found");
    expect(screen.getByLabelText("Note (optional)")).toBeInTheDocument();
  });

  it("says when nothing is waiting, and how handled requests are kept", () => {
    const { unmount } = render(<TakedownListView data={list([])} status="open" />);
    expect(screen.getByText("No open requests")).toBeInTheDocument();
    unmount();
    render(<TakedownListView data={{ items: [request({ status: "done", handledBy: "B", handledAt: "2026-12-08T10:00:00+07:00", note: "ok" })], counts: { open: 0, done: 1, dismissed: 0 } }} status="done" />);
    expect(screen.getByText("Handled requests are deleted after 90 days.")).toBeInTheDocument();
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("B, 10:00 · 08/12/2026");
  });
});
