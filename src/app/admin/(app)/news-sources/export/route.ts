import { NextResponse } from "next/server";
import { newsSourcesToCsv } from "@/features/admin/lib/news-source-csv";
import { exportFileName } from "@/lib/format";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { LOGIN_PATH, getSessionToken } from "@/server/admin-session";

/**
 * GET /admin/news-sources/export — the news sites as a CSV file (the import's columns), for a
 * logged-in editor; without a session, the login page. The file opens in Excel with its Vietnamese intact (BOM).
 */
export async function GET(req: Request) {
  const token = await getSessionToken();
  const login = () => NextResponse.redirect(new URL(LOGIN_PATH, req.url));
  if (!token) return login();
  try {
    const csv = newsSourcesToCsv(await adminApi.listNewsSources(token));
    return new Response(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${exportFileName("NewsSites", new Date())}"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) return login();
    if (error instanceof AdminApiError) return NextResponse.json({ error: error.message }, { status: 502 });
    throw error;
  }
}
