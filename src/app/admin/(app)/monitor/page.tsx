import { redirect } from "next/navigation";

/** "Monitor" in the sidebar opens its first log. */
export default function AdminMonitorPage() {
  redirect("/admin/monitor/crawl");
}
