import { type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { clientIp } from "@/server/backend";
import { recordSearch } from "@/server/posts";

/** Longest keyword worth logging; the backend rejects longer ones anyway. */
const MAX_LENGTH = 100;

/**
 * POST /api/search-log { q } → 204. Called by the search page once the visitor has stopped typing. The log is
 * anonymous (keyword and time only) and best effort: a failure is logged and never shown to the visitor.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const q = typeof body?.q === "string" ? body.q.trim() : "";
  if (q.length >= 2 && q.length <= MAX_LENGTH) {
    try {
      await recordSearch(q, clientIp(req.headers));
    } catch (error) {
      unstable_rethrow(error);
      console.error("search log failed", error);
    }
  }
  return new Response(null, { status: 204 });
}
