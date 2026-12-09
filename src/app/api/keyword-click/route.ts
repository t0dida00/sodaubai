import { type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { clientIp } from "@/server/backend";
import { recordKeywordClick } from "@/server/posts";

/**
 * POST /api/keyword-click { keyword } → 204. Sent by the home page when a suggested keyword is clicked. Anonymous
 * (the backend counts keyword and day only) and best effort: a failure is logged and never shown.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const keyword = typeof body?.keyword === "string" ? body.keyword.trim() : "";
  if (keyword && keyword.length <= 200) {
    try {
      await recordKeywordClick(keyword, clientIp(req.headers));
    } catch (error) {
      unstable_rethrow(error);
      console.error("keyword click failed", error);
    }
  }
  return new Response(null, { status: 204 });
}
