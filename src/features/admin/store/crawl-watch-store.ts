import { create } from "zustand";

/** A crawl an editor has just asked for; `previous` is when the channel's crawl before it finished. */
interface AskedCrawl {
  id: string;
  name: string;
  previous: string | null;
}

export const useCrawlWatchStore = create<{ asked: AskedCrawl[] }>(() => ({ asked: [] }));

/** Tells the watcher that this crawl was queued ("Crawl now"), so its progress toast shows at once. */
export const followCrawl = (crawl: AskedCrawl) =>
  useCrawlWatchStore.setState((s) => ({ asked: [...s.asked, crawl] }));
