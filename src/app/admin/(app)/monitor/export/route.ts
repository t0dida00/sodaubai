import { NextResponse } from "next/server";
import { adminApi } from "@/server/admin-api";
import { passDownload } from "@/server/admin-download";
import type { ActivityCategory } from "@/types/admin";

const ACTIVITY_LOGS: ActivityCategory[] = ["posts", "takedowns", "settings"];

/** The filters passed on to the backend; anything else in the address is dropped. */
const FILTERS = ["status", "from", "to"];

/**
 * GET /admin/monitor/export?log=crawl|posts|takedowns|settings&status&from&to — one Monitor log under its filters as
 * a CSV file built by the backend (every matching entry, newest first, up to 10,000), for a logged-in editor.
 */
export function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const log = query.get("log") ?? "";
  const params = new URLSearchParams();
  for (const name of FILTERS) {
    const value = query.get(name);
    if (value) params.set(name, value);
  }
  if (log === "crawl") return passDownload(req, (token) => adminApi.exportLog(token, "crawls", params));
  if (!ACTIVITY_LOGS.includes(log as ActivityCategory)) return NextResponse.json({ error: "Unknown log" }, { status: 404 });
  params.set("category", log);
  return passDownload(req, (token) => adminApi.exportLog(token, "activity", params));
}
