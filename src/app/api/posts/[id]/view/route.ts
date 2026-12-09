import { type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { clientIp } from "@/server/backend";
import { recordView } from "@/server/posts";

/**
 * POST /api/posts/:id/view → 204. Sent once by a post's public page when it is shown. Anonymous (the backend counts
 * post and day only; the visitor's address only lets it skip a reload) and best effort: a failure is logged, never shown.
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/posts/[id]/view">) {
  const { id } = await ctx.params;
  if (id && id.length <= 200) {
    try {
      await recordView(id, clientIp(req.headers));
    } catch (error) {
      unstable_rethrow(error);
      console.error("post view failed", error);
    }
  }
  return new Response(null, { status: 204 });
}
