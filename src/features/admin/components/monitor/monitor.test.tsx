import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ActivityEntry, ActivityLog, ChannelCrawls, CrawlLog, CrawlLogEntry } from "@/types/admin";
import { ActivityLogView, CrawlLogView, describeActivity, formatDuration, monitorHref } from "./monitor";
import { parseMonitorView } from "./monitor-content";

const crawl = (over: Partial<CrawlLogEntry> = {}): CrawlLogEntry => ({
  id: 1,
  status: "succeeded",
  startedAt: "2026-12-08T09:00:00+07:00",
  finishedAt: "2026-12-08T09:00:42+07:00",
  durationSeconds: 42,
  channel: { id: "review-sg", name: "Review Sài Gòn", url: "https://www.facebook.com/groups/reviewsg" },
  bot: { id: 1, label: "Bot Sài Gòn 1" },
  found: 12,
  new: 3,
  message: null,
  ...over,
});

const channel = (over: Partial<ChannelCrawls> = {}): ChannelCrawls => ({
  id: "review-sg",
  name: "Review Sài Gòn",
  url: "https://www.facebook.com/groups/reviewsg",
  active: true,
  bot: { id: 1, label: "Bot Sài Gòn 1" },
  botStatus: "active",
  lastCrawledAt: "2026-12-08T09:00:42+07:00",
  lastCrawl: { status: "succeeded", startedAt: "2026-12-08T09:00:00+07:00", found: 12, new: 3, message: null },
  ...over,
});

const crawlLog = (items: CrawlLogEntry[], channels: ChannelCrawls[] = [channel()], total = items.length): CrawlLog => ({
  items,
  total,
  page: 1,
  pageSize: 30,
  channels,
});

const entry = (over: Partial<ActivityEntry> & Pick<ActivityEntry, "action" | "details">): ActivityEntry =>
  ({ id: 1, at: "2026-12-08T10:00:00+07:00", editor: "An", category: "posts", post: null, target: "", ...over }) as ActivityEntry;

const activityLog = (items: ActivityEntry[], total = items.length): ActivityLog => ({
  items,
  total,
  page: 1,
  pageSize: 30,
  counts: { posts: 7, takedowns: 2, settings: 5 },
});

describe("monitorHref / parseMonitorView", () => {
  it("gives each log its own page, with filters and page number only when used", () => {
    expect(monitorHref({ tab: "crawl" })).toBe("/admin/monitor/crawl");
    expect(monitorHref({ tab: "crawl", status: "failed", group: "review-sg", page: 2 })).toBe(
      "/admin/monitor/crawl?status=failed&group=review-sg&page=2",
    );
    expect(monitorHref({ tab: "settings", page: 1 })).toBe("/admin/monitor/settings");
    expect(parseMonitorView("crawl", { status: "failed", group: "review-sg", page: "2" })).toEqual({
      tab: "crawl",
      status: "failed",
      group: "review-sg",
      page: 2,
    });
  });

  it("falls back to the defaults for unknown values, and keeps crawl filters to the crawl log", () => {
    expect(parseMonitorView("crawl", { status: "nope", page: "-3" })).toEqual({ tab: "crawl", status: undefined, group: undefined, page: 1 });
    expect(parseMonitorView("posts", { status: "failed", group: "g", page: "4" })).toEqual({
      tab: "posts",
      status: undefined,
      group: undefined,
      page: 4,
    });
  });
});

describe("CrawlLogView", () => {
  it("shows each channel's account and last crawl", () => {
    render(
      <CrawlLogView
        data={crawlLog([], [channel(), channel({ id: "b", name: "Nhóm B", bot: null, botStatus: "", lastCrawledAt: null, lastCrawl: null })])}
        view={{ tab: "crawl", page: 1 }}
      />,
    );
    const table = screen.getByRole("table", { name: "Last crawl of each channel" });
    const [first, second] = within(table).getAllByRole("row").slice(1);
    expect(first).toHaveTextContent("Review Sài Gòn");
    expect(first).toHaveTextContent("Bot Sài Gòn 1");
    expect(first).toHaveTextContent("Bot Sài Gòn 1Active");
    expect(first).toHaveTextContent("12 read · 3 new");
    expect(within(first).getByRole("link", { name: "Review Sài Gòn" })).toHaveAttribute("href", "/admin/monitor/crawl?group=review-sg");
    expect(second).toHaveTextContent("No bot assigned");
    expect(second).toHaveTextContent("Never crawled");
  });

  it("lists every crawl with time, channel, account, posts, duration and outcome", () => {
    render(
      <CrawlLogView
        data={crawlLog([
          crawl(),
          crawl({ id: 2, status: "failed", found: 0, new: 0, durationSeconds: 185, message: "Phiên đăng nhập đã hết hạn" }),
          crawl({ id: 3, status: "running", finishedAt: null, durationSeconds: null, channel: null, bot: null }),
        ])}
        view={{ tab: "crawl", page: 1 }}
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Crawl history" })).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("09:00");
    expect(rows[0]).toHaveTextContent("Bot Sài Gòn 1");
    expect(rows[0]).toHaveTextContent("12 read3 new");
    expect(rows[0]).toHaveTextContent("42 s");
    expect(rows[0]).toHaveTextContent("Succeeded");
    expect(rows[1]).toHaveTextContent("3 min 5 s");
    expect(rows[1]).toHaveTextContent("FailedPhiên đăng nhập đã hết hạn");
    expect(rows[2]).toHaveTextContent("Channel deleted");
    expect(rows[2]).toHaveTextContent("Running");
  });

  it("filters by outcome and channel, shows the newest entries and offers the whole log", () => {
    render(
      <CrawlLogView data={{ ...crawlLog([crawl()], [channel()], 75), page: 2 }} view={{ tab: "crawl", page: 2, status: "failed", group: "review-sg" }} />,
    );
    const filters = screen.getByRole("navigation", { name: "Filter by outcome" });
    expect(within(filters).getByRole("link", { name: "Failed" })).toHaveAttribute("aria-current", "true");
    expect(within(filters).getByRole("link", { name: "All" })).toHaveAttribute("href", "/admin/monitor/crawl?group=review-sg");
    expect(within(filters).getByRole("link", { name: /Channel: Review Sài Gòn/ })).toHaveAttribute("href", "/admin/monitor/crawl?status=failed");
    // Only the newest entries, no pages: the whole log opens in the trace view
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
    expect(screen.getByText("Latest 1 of 75 entries.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View all logs (75)" })).toBeEnabled();
  });

  it("says when there is no crawl yet", () => {
    render(<CrawlLogView data={crawlLog([])} view={{ tab: "crawl", page: 1 }} />);
    expect(screen.getByText("No crawls yet")).toBeInTheDocument();
  });
});

describe("describeActivity", () => {
  it("describes post actions like the post history, and settings actions", () => {
    expect(describeActivity(entry({ action: "state", details: { from: "draft", to: "published" } }))).toBe(
      "Moved from “Pending review” to “Published”",
    );
    expect(describeActivity(entry({ action: "takedown", details: { status: "done" } }))).toBe("Revoke request: Done");
    expect(describeActivity(entry({ action: "settings", details: { fields: ["crawlEnabled", "siteUrl"] } }))).toBe(
      "Changed settings: crawling new posts, site address",
    );
    expect(describeActivity(entry({ action: "channel.update", details: { channel: "g", active: false } }))).toBe(
      "Edited a channel (paused)",
    );
    expect(describeActivity(entry({ action: "bot.update", details: { bot: 1, status: "paused" } }))).toBe("Edited a bot account (Paused)");
  });

  it("formats durations", () => {
    expect(formatDuration(42)).toBe("42 s");
    expect(formatDuration(120)).toBe("2 min");
  });
});

describe("ActivityLogView", () => {
  it("lists who did what on which post or setting, the system included", () => {
    render(
      <ActivityLogView
        category="posts"
        data={activityLog([
          entry({ action: "state", details: { from: "draft", to: "rejected" }, post: { id: "p1", title: "Quán phở bị tố", state: "rejected" } }),
          entry({ id: 2, editor: "", action: "state", details: { from: "draft", to: "rejected", auto: true }, post: { id: "p2", title: "", state: "" } }),
          entry({ id: 3, category: "settings", action: "bot.update", details: { bot: 1 }, target: "Bot Sài Gòn 1" }),
        ])}
      />,
    );
    const rows = within(screen.getByRole("table", { name: "Activity log" })).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("An");
    expect(rows[0]).toHaveTextContent("Moved from “Pending review” to “Rejected”");
    expect(within(rows[0]).getByRole("link", { name: "Quán phở bị tố" })).toHaveAttribute("href", "/admin/posts/p1");
    expect(rows[1]).toHaveTextContent("System");
    expect(rows[1]).toHaveTextContent("Rejected automatically");
    expect(rows[1]).toHaveTextContent("Post deleted (p2)");
    expect(rows[2]).toHaveTextContent("Bot Sài Gòn 1");
  });

  it("says when a group is empty", () => {
    render(<ActivityLogView category="takedowns" data={activityLog([])} />);
    expect(screen.getByText("Revoke requests done or dismissed will show here.")).toBeInTheDocument();
  });
});
