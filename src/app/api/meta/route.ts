import { NextResponse, connection } from "next/server";
import { dataErrorResponse } from "@/server/api-error";
import { getMeta } from "@/server/posts";

/**
 * GET /api/meta — groups, topics and keywords of the published posts. Answered per request (connection()): the
 * image is built without a backend, so a prerendered answer would be the empty site, kept for good. getMeta still
 * caches the backend's answer for minutes, expired by the admin's changes (PUBLIC_POSTS_TAG).
 */
export async function GET() {
  await connection();
  try {
    return NextResponse.json(await getMeta());
  } catch (error) {
    return dataErrorResponse(error);
  }
}
