import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadActivityLog, loadCrawlLog } from "@/features/admin/actions";
import type { ActivityEntry, CrawlLogEntry } from "@/types/admin";
import { activityLine, crawlLine, LogPanel } from "./log-trace";
import { MonitorBoard } from "./monitor-board";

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
afterEach(() => {
  vi.mocked(loadCrawlLog).mockReset();
  vi.mocked(loadActivityLog).mockReset();
});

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
    expect(crawlLine(crawl(1))).toMatchObject({
      level: "Succeeded",
      tone: "ok",
      message: "CHECK VAR ĐƯỜNG PHỐ · SV Oulu 1 · 19 read / 3 new · 26s",
      failed: false,
    });
    expect(crawlLine(crawl(4, { status: "interrupted" }))).toMatchObject({ failed: true });
    expect(crawlLine(crawl(2, { status: "failed", message: "Facebook yêu cầu xác minh", durationSeconds: 4 }))).toMatchObject({
      tone: "danger",
      failed: true,
      message: "CHECK VAR ĐƯỜNG PHỐ · SV Oulu 1 · 4s · Facebook yêu cầu xác minh",
    });
    const auto = {
      id: 9,
      at: "2026-12-08T08:00:00+07:00",
      editor: "",
      category: "posts",
      post: { id: "fb-1", title: "Khởi tố 3 người", state: "rejected" },
      target: "",
      kind: "rejected",
      action: "state",
      details: { from: "draft", to: "rejected", auto: true },
    } as ActivityEntry;
    // The level is what the action did; who did it opens the message
    expect(activityLine(auto)).toMatchObject({
      level: "Rejected",
      tone: "danger",
      message: "System · Rejected automatically: nobody handled it within 24 hours — Khởi tố 3 người",
    });
  });
});

describe("LogPanel", () => {
  it("shows the log in a box of fixed height, one truncated line per entry, loading more as its end comes into view", async () => {
    const user = userEvent.setup();
    vi.mocked(loadCrawlLog)
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2)], total: 3, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(2), crawl(1, { status: "failed", message: "Hết phiên" })], total: 3, page: 2 });
    render(<LogPanel source={{ kind: "crawl" }} title="Crawl log" />);

    const log = screen.getByRole("list", { name: "Crawl log" });
    expect(log).toHaveClass("h-[420px]", "overflow-y-auto");
    expect(loadCrawlLog).toHaveBeenCalledWith({ status: undefined, from: undefined, to: undefined }, 1);
    // While the end of the list stays in view the next page loads, without repeating an entry already shown
    await vi.waitFor(() => expect(within(log).getByText(/End of log \(3 entries\)/)).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: undefined, from: undefined, to: undefined }, 2);
    expect(loadCrawlLog).toHaveBeenCalledTimes(2);
    expect(within(log).getAllByRole("listitem")).toHaveLength(4); // 3 lines + the end marker
    expect(within(log).getByText(/Hết phiên/)).toBeInTheDocument();
    // A failed crawl's line has a red background; the others do not
    expect(within(log).getByText(/Hết phiên/).closest("li")).toHaveClass("bg-danger-soft");
    expect(within(log).getAllByRole("listitem")[0]).not.toHaveClass("bg-danger-soft");
    const first = within(log).getAllByRole("button", { expanded: false })[0];
    expect(first).toHaveTextContent("08/12 07:49:58");
    expect(first.querySelector(".truncate")).not.toBeNull();
    // Nothing more is asked once the end is reached
    fire();
    expect(loadCrawlLog).toHaveBeenCalledTimes(2);
    // A line opens whole on click
    await user.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
  });

  it("filters by status and date range, starting the list again; Clear shows everything", async () => {
    const user = userEvent.setup();
    vi.mocked(loadCrawlLog)
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2), crawl(1)], total: 3, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(2, { status: "failed" })], total: 1, page: 1 })
      .mockResolvedValueOnce({ items: [crawl(3), crawl(2), crawl(1)], total: 3, page: 1 });
    render(<LogPanel source={{ kind: "crawl" }} title="Crawl log" />);
    await vi.waitFor(() => expect(screen.getByText("3/3 entries")).toBeInTheDocument());

    const filter = screen.getByRole("form", { name: "Filter Crawl log" });
    const apply = within(filter).getByRole("button", { name: "Apply" });
    expect(apply).toBeDisabled(); // nothing changed yet
    const status = within(filter).getByLabelText("Status");
    expect(within(status).getAllByRole("option").map((o) => o.textContent)).toEqual(["All", "Running", "Succeeded", "Failed", "Interrupted"]);
    await user.selectOptions(status, "failed");
    await user.type(within(filter).getByLabelText("From"), "2026-12-05");
    await user.type(within(filter).getByLabelText("To"), "2026-12-06");
    await user.click(apply);

    await vi.waitFor(() => expect(screen.getByText("1/1 entries matching the filters")).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: "failed", from: "2026-12-05", to: "2026-12-06" }, 1);
    expect(screen.getAllByRole("listitem")).toHaveLength(2); // 1 line + the end marker

    await user.click(within(filter).getByRole("button", { name: "Clear" }));
    await vi.waitFor(() => expect(screen.getByText("3/3 entries")).toBeInTheDocument());
    expect(loadCrawlLog).toHaveBeenLastCalledWith({ status: undefined, from: undefined, to: undefined }, 1);
    expect(within(filter).getByLabelText("From")).toHaveValue("");
    expect(status).toHaveValue("");
  });

  it("offers an activity log's own statuses, refuses an end date before the start, and says when nothing matches", async () => {
    const user = userEvent.setup();
    vi.mocked(loadActivityLog)
      .mockResolvedValueOnce({ items: [], total: 0, page: 1 })
      .mockResolvedValueOnce({ items: [], total: 0, page: 1 });
    render(<LogPanel source={{ kind: "activity", category: "settings" }} title="Settings log" />);
    const filter = screen.getByRole("form", { name: "Filter Settings log" });
    expect(within(within(filter).getByLabelText("Status")).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "All",
      "Settings",
      "Channel",
      "Bot account",
      "News site",
    ]);
    await user.type(within(filter).getByLabelText("From"), "2026-12-08");
    await user.type(within(filter).getByLabelText("To"), "2026-12-01");
    await user.click(within(filter).getByRole("button", { name: "Apply" }));
    expect(within(filter).getByRole("alert")).toHaveTextContent("The end date is before the start date");
    expect(loadActivityLog).toHaveBeenCalledTimes(1); // only the first, unfiltered load

    await user.selectOptions(within(filter).getByLabelText("Status"), "bot");
    await user.clear(within(filter).getByLabelText("To"));
    await user.click(within(filter).getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("No log entries match the filters.")).toBeInTheDocument();
    expect(loadActivityLog).toHaveBeenLastCalledWith("settings", 1, { from: "2026-12-08", to: undefined, status: "bot" });
  });

  it("shows a failure with a way to try again", async () => {
    vi.mocked(loadActivityLog).mockResolvedValueOnce({ error: "Could not load the log" });
    render(<LogPanel source={{ kind: "activity", category: "posts" }} title="Post log" />);
    expect(await screen.findByText("Could not load the log")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("MonitorBoard", () => {
  it("puts the four logs on one page, each in a section the sidebar can jump to", () => {
    vi.mocked(loadCrawlLog).mockResolvedValue({ items: [], total: 0, page: 1 });
    vi.mocked(loadActivityLog).mockResolvedValue({ items: [], total: 0, page: 1 });
    const { container } = render(<MonitorBoard />);
    expect(screen.getByRole("heading", { level: 1, name: "Monitor" })).toBeInTheDocument();
    expect([...container.querySelectorAll("section")].map((s) => s.id)).toEqual(["crawl", "posts", "takedowns", "settings"]);
    expect(screen.getByRole("region", { name: "Revoke log" })).toContainElement(screen.getByRole("list", { name: "Revoke log" }));
    expect(loadActivityLog).toHaveBeenCalledWith("takedowns", 1, { from: undefined, to: undefined, status: undefined });
  });
});

describe("Export CSV", () => {
  it("builds the export address of a log from the filters it shows", async () => {
    const { exportHref } = await import("./log-trace");
    expect(exportHref({ kind: "crawl" }, { status: "", from: "", to: "" })).toBe("/admin/monitor/export?log=crawl");
    expect(exportHref({ kind: "activity", category: "posts" }, { status: "published", from: "2026-12-01", to: "2026-12-08" })).toBe(
      "/admin/monitor/export?log=posts&status=published&from=2026-12-01&to=2026-12-08",
    );
  });

  it("links each log to its file, following the applied filters only", async () => {
    vi.mocked(loadCrawlLog).mockResolvedValue({ items: [], total: 0, page: 1 });
    render(<LogPanel source={{ kind: "crawl" }} title="Crawl log" />);
    const link = screen.getByRole("link", { name: /export csv/i });
    expect(link).toHaveAttribute("href", "/admin/monitor/export?log=crawl");
    await userEvent.selectOptions(screen.getByLabelText("Status"), "failed");
    expect(link).toHaveAttribute("href", "/admin/monitor/export?log=crawl");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByRole("link", { name: /export csv/i })).toHaveAttribute("href", "/admin/monitor/export?log=crawl&status=failed");
  });
});
