import { POST_REQUEST_STATUS_LABEL } from "@/lib/constants";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { BotAccount, PostRequestList, PostRequestStatus } from "@/types/admin";
import { LoadError } from "../admin-page";
import { RequestListView, requestsHref } from "./request-list";

type SearchParams = Record<string, string | string[] | undefined>;

/** Loads the requests of the status and page in the URL (`?status=&page=`, the open ones and page 1 by default). */
export async function RequestsContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { token } = await getEditor();
  const params = await searchParams;
  const status: PostRequestStatus =
    typeof params.status === "string" && params.status in POST_REQUEST_STATUS_LABEL ? (params.status as PostRequestStatus) : "open";
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  let data: PostRequestList;
  try {
    data = await adminApi.listPostRequests(token, status, page);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load the requests" message={error.message} retryHref={requestsHref(status, page)} />;
  }
  // Checking a Facebook link reads it with an account an editor picks, so the list needs them.
  // Only the open tab can check anything, so the handled tabs do not pay for the call.
  // A failure here only leaves the picker empty: the rest of the page still works.
  const bots: BotAccount[] = status === "open" ? await adminApi.listBots(token).catch(() => []) : [];
  return <RequestListView data={data} status={status} bots={bots} />;
}

/** Open requests, next to "Post requests" in the sidebar; nothing when there are none or the count fails. */
export async function OpenRequestCount() {
  const { token } = await getEditor();
  const count = await adminApi
    .listPostRequests(token, "open", 1)
    .then((list) => list.counts.open)
    .catch(() => 0);
  if (!count) return null;
  return (
    <span className="min-w-6 rounded-full bg-surface px-1.5 text-center text-xs font-semibold leading-5 tabular-nums text-ink">
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> open requests</span>
    </span>
  );
}
