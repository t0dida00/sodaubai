import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TOAST_MS, Toaster, toast, toastProgress, withToast } from "./toast";

describe("Toaster", () => {
  afterEach(() => vi.useRealTimers());

  it("announces a message in a polite live region fixed to the bottom-right corner", () => {
    render(<Toaster />);
    const region = screen.getByRole("status", { name: "Notifications" });
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveClass("fixed", "bottom-4", "sm:right-6", "sm:left-auto");
    expect(region).toBeEmptyDOMElement();

    act(() => toast("Post published"));
    expect(within(region).getByText("Post published")).toBeInTheDocument();
  });

  it("leaves by itself after a few seconds", () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => toast("Changes saved"));
    act(() => vi.advanceTimersByTime(TOAST_MS - 1));
    expect(screen.getByText("Changes saved")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Changes saved")).not.toBeInTheDocument();
  });

  it("can be closed, and keeps only the three newest", async () => {
    const user = userEvent.setup();
    render(<Toaster />);
    act(() => ["một", "hai", "ba", "bốn"].forEach(toast));
    expect(screen.queryByText("một")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Dismiss notification" })).toHaveLength(3);

    await user.click(screen.getAllByRole("button", { name: "Dismiss notification" })[0]);
    expect(screen.queryByText("hai")).not.toBeInTheDocument();
    expect(screen.getByText("bốn")).toBeInTheDocument();
  });
});

describe("toastProgress", () => {
  afterEach(() => vi.useRealTimers());

  it("stays with a spinner while the work goes on, then becomes a confirmation that leaves by itself", () => {
    vi.useFakeTimers();
    const { container } = render(<Toaster />);
    let progress!: ReturnType<typeof toastProgress>;
    act(() => void (progress = toastProgress("Waiting to crawl…")));
    act(() => vi.advanceTimersByTime(TOAST_MS * 5));
    expect(screen.getByText("Waiting to crawl…")).toBeInTheDocument();
    expect(container.querySelector("[data-pending]")).toBeInTheDocument();

    act(() => progress.update("Crawling…"));
    expect(screen.getByText("Crawling…")).toBeInTheDocument();

    act(() => progress.done("Đã quét xong"));
    expect(container.querySelector("[data-pending]")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TOAST_MS - 1));
    expect(screen.getByText("Đã quét xong")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText("Đã quét xong")).not.toBeInTheDocument();
  });

  it("is not pushed out by newer confirmations, can be taken away, and still tells the outcome after being closed", async () => {
    const user = userEvent.setup();
    render(<Toaster />);
    let progress!: ReturnType<typeof toastProgress>;
    act(() => void (progress = toastProgress("Crawling…")));
    act(() => ["một", "hai", "ba"].forEach(toast));
    expect(screen.getByText("Crawling…")).toBeInTheDocument();
    expect(screen.queryByText("một")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Dismiss notification" })[0]);
    expect(screen.queryByText("Crawling…")).not.toBeInTheDocument();
    act(() => progress.done("Đã quét xong"));
    expect(screen.getByText("Đã quét xong")).toBeInTheDocument();

    let other!: ReturnType<typeof toastProgress>;
    act(() => void (other = toastProgress("Đang làm…")));
    act(() => other.dismiss());
    expect(screen.queryByText("Đang làm…")).not.toBeInTheDocument();
  });
});

describe("withToast", () => {
  it("shows the toast only when the action succeeded, and passes the result on", async () => {
    render(<Toaster />);
    const ok = withToast(async () => ({ doneAt: 1 }) as { error?: string; doneAt?: number }, "Đã lưu");
    const refused = withToast(async () => ({ error: "Không lưu được" }) as { error?: string }, "Đã lưu");

    await act(async () => expect(await refused({}, null)).toEqual({ error: "Không lưu được" }));
    expect(screen.queryByText("Đã lưu")).not.toBeInTheDocument();

    await act(async () => expect(await ok({}, null)).toEqual({ doneAt: 1 }));
    expect(screen.getByText("Đã lưu")).toBeInTheDocument();
  });
});
