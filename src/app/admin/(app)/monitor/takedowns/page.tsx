import { MonitorPage } from "@/features/admin/components/monitor";

export default function AdminMonitorTakedownsPage({ searchParams }: PageProps<"/admin/monitor/takedowns">) {
  return <MonitorPage tab="takedowns" searchParams={searchParams} />;
}
