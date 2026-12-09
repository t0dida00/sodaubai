import { MonitorPage } from "@/features/admin/components/monitor";

export default function AdminMonitorPostsPage({ searchParams }: PageProps<"/admin/monitor/posts">) {
  return <MonitorPage tab="posts" searchParams={searchParams} />;
}
