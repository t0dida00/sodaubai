import { CRAWL_OUTCOME_LABEL, RECENT_LOGS } from "@/lib/constants";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { ActivityLog, CrawlLog, CrawlOutcome } from "@/types/admin";
import { LoadError } from "../admin-page";
import { ActivityLogView, CrawlLogView, monitorHref, type MonitorTab, type MonitorView } from "./monitor";

type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Reads a Monitor page's view from its URL; unknown values fall back to the defaults. */
export function parseMonitorView(tab: MonitorTab, params: SearchParams): MonitorView {
  const status = one(params.status);
  const page = Number(one(params.page));
  return {
    tab,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    status: tab === "crawl" && status && status in CRAWL_OUTCOME_LABEL ? (status as CrawlOutcome) : undefined,
    group: (tab === "crawl" && one(params.group)) || undefined,
  };
}

/** Loads one log: the crawl log, or one group of the activity log. */
export async function MonitorContent({ tab, searchParams }: { tab: MonitorTab; searchParams: Promise<SearchParams> }) {
  const { token } = await getEditor();
  const view = parseMonitorView(tab, await searchParams);
  let crawls: CrawlLog | null = null;
  let activity: ActivityLog | null = null;
  let failure: string | null = null;
  try {
    if (view.tab === "crawl") {
      // The page shows the newest entries; the rest is in the "all logs" view
      crawls = await adminApi.crawlLog(token, { status: view.status, group: view.group, page: 1, pageSize: RECENT_LOGS });
    } else {
      activity = await adminApi.activityLog(token, view.tab, 1, RECENT_LOGS);
    }
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    failure = error.message;
  }

  if (failure !== null) return <LoadError title="Could not load the log" message={failure} retryHref={monitorHref(view)} />;
  if (crawls) return <CrawlLogView data={crawls} view={view} />;
  if (activity && view.tab !== "crawl") return <ActivityLogView data={activity} category={view.tab} />;
  return null;
}
