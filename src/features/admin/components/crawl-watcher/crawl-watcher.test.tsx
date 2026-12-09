import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { crawlStatus } from "@/features/admin/actions";
import { router, setTestUrl } from "@/test/navigation";
import type { CrawlStatus } from "@/types/admin";
import { followCrawl } from "../../store/crawl-watch-store";
import { CRAWL_IDLE_POLL_MS, CRAWL_POLL_MS, CrawlWatcher } from "./crawl-watcher";

vi.mock("@/features/admin/actions", () => ({ crawlStatus: vi.fn(async () => ({ crawls: [] })) }));

const idle: CrawlStatus = {
  id: "review-sai-gon",
  name: "Review Sài Gòn",
  crawlState: null,
  lastCrawl: { status: "succeeded", new: 1, message: null, finishedAt: "2026-12-08T05:00:00+07:00" },
};
const finished = (lastCrawl: Partial<NonNullable<CrawlStatus["lastCrawl"]>>): CrawlStatus => ({
  ...idle,
  lastCrawl: { status: "succeeded", new: 0, message: null, finishedAt: "2026-12-08T06:00:00+07:00", ...lastCrawl },
});

const answer = (...crawls: CrawlStatus[]) => vi.mocked(crawlStatus).mockResolvedValue({ crawls });
const toasts = () => useToastStore.getState().toasts.map((t) => [t.message, t.pending]);
/** Lets the pending check finish; with `ms`, first lets that much time pass. */
const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("CrawlWatcher", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("shows a crawl's progress as soon as the admin loads, on whatever page, and keeps it until the outcome", async () => {
    setTestUrl("/admin/posts");
    answer({ ...idle, crawlState: "queued" });
    render(<CrawlWatcher />);
    await wait();
    expect(toasts()).toEqual([["Waiting to crawl Review Sài Gòn…", true]]);
    expect(router.refresh).not.toHaveBeenCalled();

    // Checked every few seconds; the current page is reloaded whenever the crawl moves on
    answer({ ...idle, crawlState: "running" });
    await wait(CRAWL_POLL_MS);
    expect(toasts()).toEqual([["Crawling Review Sài Gòn…", true]]);
    expect(router.refresh).toHaveBeenCalledTimes(1);
    await wait(CRAWL_POLL_MS);
    expect(router.refresh).toHaveBeenCalledTimes(1);

    // Moving to another page keeps the same toast
    await act(async () => setTestUrl("/admin/bots"));
    await wait();
    expect(toasts()).toEqual([["Crawling Review Sài Gòn…", true]]);

    answer(finished({ new: 5 }));
    await wait(CRAWL_POLL_MS);
    expect(toasts()).toEqual([["Crawled Review Sài Gòn: 5 new posts to review", false]]);
    expect(router.refresh).toHaveBeenCalledTimes(2);

    // Nothing left to follow: back to the slow rhythm
    const checks = vi.mocked(crawlStatus).mock.calls.length;
    await wait(CRAWL_POLL_MS * 3);
    expect(crawlStatus).toHaveBeenCalledTimes(checks);
  });

  it("checks every 30 seconds while nothing is going on, so a scheduled crawl shows up by itself", async () => {
    answer(idle);
    render(<CrawlWatcher />);
    await wait();
    expect(crawlStatus).toHaveBeenCalledTimes(1);
    await wait(CRAWL_IDLE_POLL_MS - 1);
    expect(crawlStatus).toHaveBeenCalledTimes(1);

    answer({ ...idle, crawlState: "running" });
    await wait(1);
    expect(crawlStatus).toHaveBeenCalledTimes(2);
    expect(toasts()).toEqual([["Crawling Review Sài Gòn…", true]]);

    // Now followed at the fast rhythm
    await wait(CRAWL_POLL_MS);
    expect(crawlStatus).toHaveBeenCalledTimes(3);
  });

  it("does not check a hidden tab while nothing is going on", async () => {
    answer(idle);
    render(<CrawlWatcher />);
    await wait();
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await wait(CRAWL_IDLE_POLL_MS * 2);
    expect(crawlStatus).toHaveBeenCalledTimes(1);
    visibility.mockRestore();
  });

  it("shows the toast at once for a crawl just asked for, and says when it found nothing new", async () => {
    answer(idle);
    render(<CrawlWatcher />);
    await wait();
    expect(toasts()).toEqual([]);

    answer({ ...idle, crawlState: "queued" });
    act(() => followCrawl({ id: idle.id, name: idle.name, previous: idle.lastCrawl!.finishedAt }));
    expect(toasts()).toEqual([["Waiting to crawl Review Sài Gòn…", true]]);
    await wait();
    expect(toasts()).toHaveLength(1);

    answer(finished({ new: 0 }));
    await wait(CRAWL_POLL_MS);
    expect(toasts()).toEqual([["Crawled Review Sài Gòn: no new posts", false]]);
  });

  it("takes the toast away when the crawl failed (the reason shows in the channel's row)", async () => {
    answer({ ...idle, crawlState: "running" });
    render(<CrawlWatcher />);
    await wait();
    expect(toasts()).toHaveLength(1);

    answer(finished({ status: "failed", message: "Facebook yêu cầu xác minh tài khoản (checkpoint)." }));
    await wait(CRAWL_POLL_MS);
    expect(toasts()).toEqual([]);
    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it("checks again when the browser tab is shown, survives a failed check, and cleans up on leaving", async () => {
    vi.mocked(crawlStatus).mockRejectedValueOnce(new Error("offline"));
    const { unmount } = render(<CrawlWatcher />);
    await wait();
    expect(toasts()).toEqual([]);

    answer({ ...idle, crawlState: "running" });
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    await wait();
    expect(toasts()).toEqual([["Crawling Review Sài Gòn…", true]]);

    unmount();
    expect(toasts()).toEqual([]);
  });
});
