import { NextResponse } from "next/server";
import { channelsToCsv } from "@/features/admin/lib/channel-csv";
import { exportFileName } from "@/lib/format";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { LOGIN_PATH, getSessionToken } from "@/server/admin-session";

/**
 * GET /admin/channels/export — the source channels as a CSV file (the import's columns plus "active"), for a
 * logged-in editor; without a session, the login page. The file opens in Excel with its Vietnamese intact (BOM).
 */
export async function GET() {
  const token = await getSessionToken();
  // A relative address: behind the proxy, req.url names the container (0.0.0.0:3000), not the site
  const login = () => new Response(null, { status: 307, headers: { location: LOGIN_PATH } });
  if (!token) return login();
  try {
    const csv = channelsToCsv(await adminApi.listChannels(token));
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${exportFileName("Channels", new Date())}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) return login();
    if (error instanceof AdminApiError) return NextResponse.json({ error: error.message }, { status: 502 });
    throw error;
  }
}
