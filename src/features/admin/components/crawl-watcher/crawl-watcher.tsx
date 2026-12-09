"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toastProgress } from "@/components/ui/toast";
import type { CrawlStatus } from "@/types/admin";
import { crawlStatus } from "../../actions";
import { useCrawlWatchStore } from "../../store/crawl-watch-store";

/** How often the crawls are checked while one is queued or running. */
export const CRAWL_POLL_MS = 3000;
/** How often they are checked otherwise, to notice a crawl the schedule started (only while the tab is shown). */
export const CRAWL_IDLE_POLL_MS = 30_000;

type CrawlToast = ReturnType<typeof toastProgress>;

const waitingText = (name: string) => `Waiting to crawl ${name}…`;

/**
 * Follows the channels' crawls on every admin page (mounted once in the shell, renders nothing). A crawl has one
 * toast that stays on screen with its progress ("Waiting to crawl…", then "Crawling…") whatever page the editor moves
 * to, until the crawl ends: it then becomes the confirmation with the number of new posts. A failed crawl takes the
 * toast away: its reason shows in the channel's row.
 *
 * The crawls are checked when the shell loads, on every page change, when the browser tab is shown again, when a
 * crawl is asked for, every few seconds while one is queued or running, and every 30 seconds otherwise (so a crawl
 * started by the schedule shows up by itself). When their state changes the current
 * page is reloaded, so the channel list and the drafts follow.
 */
export function CrawlWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const asked = useCrawlWatchStore((s) => s.asked);
  // Crawls being followed: channel id → its toast and when the channel's previous crawl finished
  const followed = useRef(new Map<string, { previous: string | null; toast: CrawlToast }>());
  const seen = useRef<string | null>(null);
  const checking = useRef(false);
  const [inProgress, setInProgress] = useState(false);

  const check = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    let crawls: CrawlStatus[] | undefined;
    try {
      crawls = (await crawlStatus()).crawls;
    } catch {
      // Unreachable for a moment: the next check tries again
    } finally {
      checking.current = false;
    }
    if (!crawls) return;

    for (const c of crawls) {
      const finishedAt = c.lastCrawl?.finishedAt ?? null;
      const entry = followed.current.get(c.id);
      if (c.crawlState) {
        const text = c.crawlState === "running" ? `Crawling ${c.name}…` : waitingText(c.name);
        if (entry) entry.toast.update(text);
        else followed.current.set(c.id, { previous: finishedAt, toast: toastProgress(text) });
      } else if (entry && finishedAt !== entry.previous) {
        followed.current.delete(c.id);
        if (c.lastCrawl?.status !== "succeeded") entry.toast.dismiss();
        else {
          entry.toast.done(
            c.lastCrawl.new > 0
              ? `Crawled ${c.name}: ${c.lastCrawl.new} new post${c.lastCrawl.new === 1 ? "" : "s"} to review`
              : `Crawled ${c.name}: no new posts`,
          );
        }
      }
    }
    // A channel that is gone can never finish
    for (const [id, entry] of followed.current) {
      if (!crawls.some((c) => c.id === id)) {
        entry.toast.dismiss();
        followed.current.delete(id);
      }
    }

    const state = JSON.stringify(crawls.map((c) => [c.id, c.crawlState, c.lastCrawl?.finishedAt ?? null]));
    if (seen.current !== null && seen.current !== state) router.refresh();
    seen.current = state;
    setInProgress(followed.current.size > 0);
  }, [router]);

  // A crawl just asked for: its toast shows now, before the first check says so
  useEffect(() => {
    if (asked.length === 0) return;
    for (const { id, name, previous } of asked) {
      if (!followed.current.has(id)) followed.current.set(id, { previous, toast: toastProgress(waitingText(name)) });
    }
    useCrawlWatchStore.setState({ asked: [] });
    void check();
  }, [asked, check]);

  useEffect(() => {
    void check();
  }, [pathname, check]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  useEffect(() => {
    const timer = setInterval(
      () => {
        // Nothing going on and nobody looking: the check waits until the tab is shown again
        if (inProgress || document.visibilityState === "visible") void check();
      },
      inProgress ? CRAWL_POLL_MS : CRAWL_IDLE_POLL_MS,
    );
    return () => clearInterval(timer);
  }, [inProgress, check]);

  // Leaving the admin area: nothing would finish the progress toasts any more
  useEffect(() => {
    const crawls = followed.current;
    return () => {
      for (const entry of crawls.values()) entry.toast.dismiss();
      crawls.clear();
    };
  }, []);

  return null;
}
