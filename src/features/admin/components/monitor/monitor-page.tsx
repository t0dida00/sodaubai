import { Suspense } from "react";
import { MONITOR_TABS } from "@/lib/constants";
import { AdminPage, RowsSkeleton } from "../admin-page";
import type { MonitorTab } from "./monitor";
import { MonitorContent } from "./monitor-content";

/**
 * One log of the Monitor, as a page (app/admin/(app)/monitor/<tab>/page.tsx). Its title and description are known
 * without reading the URL, so the page shell is static; only the log itself, which reads the query, is in Suspense.
 */
export function MonitorPage({ tab, searchParams }: { tab: MonitorTab; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { label, description } = MONITOR_TABS.find((t) => t.value === tab)!;
  return (
    <AdminPage title={label} description={description}>
      <Suspense fallback={<RowsSkeleton label="Loading the log" />}>
        <MonitorContent tab={tab} searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
