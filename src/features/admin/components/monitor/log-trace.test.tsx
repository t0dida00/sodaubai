import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadActivityLog, loadCrawlLog } from "@/features/admin/actions";
import type { ActivityEntry, CrawlLogEntry } from "@/types/admin";
import { activityLine, crawlLine, LogTraceButton } from "./log-trace";

vi.mock("@/features/admin/actions", () => ({
  loadCrawlLog: vi.fn(),
  loadActivityLog: vi.fn(),
}));

/** IntersectionObserver that reports the sentinel visible whenever `fire()` is called. */
let fire: () => void = () => {};
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: IntersectionObserverCallback) {}
      observe() {
        fire = () => this.cb([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
        fire();
      }
      disconnect() {}
    },
  );
});
afterEach(() => vi.mocked(loadCrawlLog).mockReset());

const crawl = (id: number, over: Partial<CrawlLogEntry> = {}): CrawlLogEntry => ({
  id,
  status: "succeeded",
  startedAt: "2026-12-08T07:49:58+07:00",
  finishedAt: "2026-12-08T07:50:24+07:00",
  durationSeconds: 26,
  channel: { id: "g", name: "CHECK VAR ĐƯỜNG PHỐ", url: "https://facebook.com/groups/g" },
  bot: { id: 1, label: "SV Oulu 1" },
  found: 19,
  new: 3,
  message: null,
  ...over,
});

describe("trace lines", () => {
  it("writes a crawl as one line with its outcome, and an action with who did it", () => {
    expect(crawlLine(crawl(1))).toMatchObject({ level: "Succeeded", tone: "ok", message: "CHECK VAR ĐƯỜNG PHỐ · SV Oulu 1 · 19 read / 3 new · 26s" });
    expect(crawlLine(crawl(2, { status: "failed", message: "Facebook yêu cầu xác minh", durationSeconds: 4 }))).toMatchObject({
      tone: "danger",
      message: "CHECK VAR ĐƯỜNG PHỐ · SV Oulu 1 · 4s · Facebook yêu cầu xác minh",
    });
    const auto = {
      id: 9,
      at: "2026-12-08T08:00:00+07:00",
      editor: "",
      category: "posts",
      post: { id: "fb-1", title: "Khởi tố 3 người", state: "rejected" },
      target: "",
      action: "state",
      details: { from: "draft", to: "rejected", auto: true },
    } as ActivityEntry;
    expect(activityLine(auto)).toMatchObject({ level: "System", message: "Rejected automatically: nobody handled it within 24 hours — Khởi tố 3 người" });
  });
});

describe("LogTraceButton", () => {
  it("opens the whole log in a modal, one truncated line per entry, loading more as the end comes into view", async () => {
    const user = userEvent.setup();
    vi.mocked(loadCrawlLog)
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2)], total: 3, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(2), crawl(1, { status: "failed", message: "Hết phiên" })], total: 3, page: 2 });
    render(<LogTraceButton source={{ kind: "crawl", status: "failed" }} total={3} title="Crawl history" />);
    await user.click(screen.getByRole("button", { name: "View all logs (3)" }));

    const dialog = screen.getByRole("dialog", { name: "All logs: Crawl history" });
    expect(loadCrawlLog).toHaveBeenCalledWith({ status: "failed", group: undefined }, 1);
    // While the end of the list stays in view the next page loads, without repeating an entry already shown
    await vi.waitFor(() => expect(within(dialog).getByText(/End of log \(3 entries\)/)).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: "failed", group: undefined }, 2);
    expect(loadCrawlLog).toHaveBeenCalledTimes(2);
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(4); // 3 lines + the end marker
    expect(within(dialog).getByText(/Hết phiên/)).toBeInTheDocument();
    const first = within(dialog).getAllByRole("button", { expanded: false })[0];
    expect(first).toHaveTextContent("08/12 07:49:58");
    expect(first.querySelector(".truncate")).not.toBeNull();
    // Nothing more is asked once the end is reached
    fire();
    expect(loadCrawlLog).toHaveBeenCalledTimes(2);

    // A line opens whole on click; Esc closes the modal
    await user.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows a failure with a way to try again, and is disabled for an empty log", async () => {
    const user = userEvent.setup();
    vi.mocked(loadActivityLog).mockResolvedValueOnce({ error: "Could not load the log" });
    const { rerender } = render(<LogTraceButton source={{ kind: "activity", category: "posts" }} total={5} title="Post log" />);
    await user.click(screen.getByRole("button", { name: "View all logs (5)" }));
    expect(await screen.findByText("Could not load the log")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    rerender(<LogTraceButton source={{ kind: "activity", category: "posts" }} total={0} title="Post log" />);
    expect(screen.getByRole("button", { name: "View all logs (0)" })).toBeDisabled();
  });

  it("filters the whole log by a date range, starting the list again; clearing the dates shows everything", async () => {
    const user = userEvent.setup();
    vi.mocked(loadCrawlLog)
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2), crawl(1)], total: 3, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(2)], total: 1, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2), crawl(1)], total: 3, page: 1 });
    render(<LogTraceButton source={{ kind: "crawl", group: "g" }} total={3} title="Crawl history" />);
    await user.click(screen.getByRole("button", { name: "View all logs (3)" }));
    const dialog = screen.getByRole("dialog");
    await vi.waitFor(() => expect(within(dialog).getByText("3/3 entries")).toBeInTheDocument());

    const filter = within(dialog).getByRole("form", { name: "Filter by date" });
    const apply = within(filter).getByRole("button", { name: "Apply" });
    expect(apply).toBeDisabled(); // nothing typed yet
    await user.type(within(filter).getByLabelText("From"), "2026-12-05");
    await user.type(within(filter).getByLabelText("To"), "2026-12-06");
    await user.click(apply);

    // The same log and filters, within the dates, from the first page again
    await vi.waitFor(() => expect(within(dialog).getByText("1/1 entries in this date range")).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: undefined, group: "g", from: "2026-12-05", to: "2026-12-06" }, 1);
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(2); // 1 line + the end marker

    await user.click(within(filter).getByRole("button", { name: "Clear dates" }));
    await vi.waitFor(() => expect(within(dialog).getByText("3/3 entries")).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: undefined, group: "g", from: undefined, to: undefined }, 1);
    expect(within(filter).getByLabelText("From")).toHaveValue("");
  });

  it("refuses an end date before the start date, and says when a range has no entries", async () => {
    const user = userEvent.setup();
    vi.mocked(loadActivityLog)
      .mockResolvedValueOnce({ items: [], total: 0, page: 1 })
      .mockResolvedValueOnce({ items: [], total: 0, page: 1 });
    render(<LogTraceButton source={{ kind: "activity", category: "settings" }} total={4} title="Settings log" />);
    await user.click(screen.getByRole("button", { name: "View all logs (4)" }));
    const filter = screen.getByRole("form", { name: "Filter by date" });
    await user.type(within(filter).getByLabelText("From"), "2026-12-08");
    await user.type(within(filter).getByLabelText("To"), "2026-12-01");
    await user.click(within(filter).getByRole("button", { name: "Apply" }));
    expect(within(filter).getByRole("alert")).toHaveTextContent("The end date is before the start date");
    expect(loadActivityLog).toHaveBeenCalledTimes(1); // only the first, unfiltered load

    await user.clear(within(filter).getByLabelText("To"));
    await user.click(within(filter).getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("No log entries in this date range.")).toBeInTheDocument();
    expect(loadActivityLog).toHaveBeenLastCalledWith("settings", 1, { from: "2026-12-08", to: undefined });
  });
});
