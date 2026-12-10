import { NextResponse, type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { backendApiUrl, backendHeaders } from "@/server/backend";

/**
 * POST /api/telegram/[secret] — the webhook Telegram posts a button press to, passed on to the backend's
 * own /telegram/{secret}.
 *
 * The backend is not reachable from the internet (Caddy only proxies the frontend), so without this route
 * Telegram's updates would never arrive and the "Publish" / "Reject" buttons under a draft would look dead.
 *
 * The secret in the path is the only thing guarding the route; it is passed on untouched and never logged.
 * The backend compares it in constant time and answers 404 when it does not match, which is what Telegram
 * then sees. 204 means the press was handled (the backend answers the button itself).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ secret: string }> }) {
  if (!process.env.BACKEND_URL) return new NextResponse(null, { status: 404 });
  const { secret } = await params;
  try {
    const res = await fetch(`${backendApiUrl()}/telegram/${encodeURIComponent(secret)}`, {
      method: "POST",
      headers: { ...backendHeaders(), "content-type": "application/json" },
      body: await req.text(),
      cache: "no-store",
    });
    // Telegram resends an update we answer with 5xx, which is what we want when the backend is down
    return new NextResponse(null, { status: res.ok ? 204 : res.status });
  } catch (error) {
    unstable_rethrow(error);
    return new NextResponse(null, { status: 502 });
  }
}
