import { MonitorPage } from "@/features/admin/components/monitor";

export default function AdminMonitorCrawlPage({ searchParams }: PageProps<"/admin/monitor/crawl">) {
  return <MonitorPage tab="crawl" searchParams={searchParams} />;
}
