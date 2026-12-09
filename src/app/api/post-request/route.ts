import { NextResponse, type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { clientIp, submitPostRequest } from "@/server/backend";

const field = (body: Record<string, unknown> | null, key: string) => (typeof body?.[key] === "string" ? (body[key] as string) : "");

const FAILED = "Chưa gửi được đề xuất, vui lòng thử lại sau";

/**
 * POST /api/post-request { url, note, name, email } — a post suggested by a visitor ("Đề xuất vụ việc"), passed on
 * to the backend, which checks it and tells the editors. 201 when stored; otherwise the backend's message (422, 429).
 * There is nowhere to store it without the backend: 503.
 */
export async function POST(req: NextRequest) {
  if (!process.env.BACKEND_URL) return NextResponse.json({ error: FAILED }, { status: 503 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // website: the form's hidden trap, passed on so the backend can drop a bot's form
  const input = {
    url: field(body, "url"),
    note: field(body, "note"),
    name: field(body, "name"),
    email: field(body, "email"),
    website: field(body, "website"),
  };
  try {
    const res = await submitPostRequest(input, clientIp(req.headers));
    if (res.status === 201) return NextResponse.json({ ok: true }, { status: 201 });
    const status = [422, 429].includes(res.status) ? res.status : 502;
    return NextResponse.json({ error: res.error ?? FAILED }, { status });
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ error: FAILED }, { status: 502 });
  }
}
