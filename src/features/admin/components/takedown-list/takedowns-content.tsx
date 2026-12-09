import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { TakedownList, TakedownStatus } from "@/types/admin";
import { TAKEDOWN_STATUS_LABEL } from "@/lib/constants";
import { LoadError } from "../admin-page";
import { TakedownListView, takedownsHref } from "./takedown-list";

/** Loads the requests of the status in the URL (`?status=`, the open ones by default). */
export async function TakedownsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await getEditor();
  const raw = (await searchParams).status;
  const status: TakedownStatus = typeof raw === "string" && raw in TAKEDOWN_STATUS_LABEL ? (raw as TakedownStatus) : "open";
  let data: TakedownList;
  try {
    data = await adminApi.listTakedowns(token, status);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load revoke requests" message={error.message} retryHref={takedownsHref(status)} />;
  }
  return <TakedownListView data={data} status={status} />;
}

/** Open requests, next to "Revoke requests" in the sidebar; nothing when there are none or the count fails. */
export async function OpenTakedownCount() {
  const { token } = await getEditor();
  const count = await adminApi
    .listTakedowns(token, "open")
    .then((list) => list.counts.open)
    .catch(() => 0);
  if (!count) return null;
  return (
    <span className="min-w-6 rounded-full bg-danger-soft px-1.5 text-center text-xs font-semibold leading-5 tabular-nums text-danger">
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> open requests</span>
    </span>
  );
}
