import { MonitorPage } from "@/features/admin/components/monitor";

export default function AdminMonitorSettingsPage({ searchParams }: PageProps<"/admin/monitor/settings">) {
  return <MonitorPage tab="settings" searchParams={searchParams} />;
}
