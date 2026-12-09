import { NextResponse } from "next/server";
import { backendApiUrl, backendHeaders, clientIp } from "@/server/backend";

/** Names the backend's media store gives its files: 32 hex digits and an extension. */
const KEY = /^[0-9a-f]{32}\.[a-z0-9]{2,4}$/;

/** Headers of the backend's answer passed on to the browser (ranges make videos seekable). */
const PASSED = ["content-type", "content-length", "content-range", "accept-ranges", "last-modified", "cache-control"];

const notFound = () => NextResponse.json({ error: "Không tìm thấy tệp" }, { status: 404 });

/**
 * GET /api/media/:key — our stored copy of a crawled image or video (`fallbackSrc` of a media item), streamed from
 * the backend's media store. The browser only talks to this app, so the backend's address stays private.
 * There is no stored media on the mock.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/media/[key]">) {
  const { key } = await ctx.params;
  if (!KEY.test(key) || !process.env.BACKEND_URL) return notFound();

  const range = request.headers.get("range");
  let res: Response;
  try {
    res = await fetch(`${backendApiUrl()}/media/${key}`, {
      headers: backendHeaders(clientIp(request.headers), range ? { range } : {}),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Không tải được tệp" }, { status: 502 });
  }
  if (res.status === 404) return notFound();
  if (!res.ok && res.status !== 206 && res.status !== 304) {
    return NextResponse.json({ error: "Không tải được tệp" }, { status: 502 });
  }

  const headers = new Headers({ "x-content-type-options": "nosniff" });
  for (const name of PASSED) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(res.body, { status: res.status, headers });
}
