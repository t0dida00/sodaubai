import { NextResponse, type NextRequest } from "next/server";
import { fromSearchParams } from "@/lib/search-params";
import { dataErrorResponse } from "@/server/api-error";
import { clientIp } from "@/server/backend";
import { listPosts } from "@/server/posts";

/** GET /api/posts?q&category&range&sort&page — unknown URL values fall back to defaults. */
export async function GET(request: NextRequest) {
  try {
    return NextResponse.json(await listPosts(fromSearchParams(request.nextUrl.searchParams), clientIp(request.headers)));
  } catch (error) {
    return dataErrorResponse(error);
  }
}
