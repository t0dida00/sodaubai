import { NextResponse, type NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { SITE } from "@/lib/site";
import { clientIp, submitTakedown } from "@/server/backend";

const field = (body: Record<string, unknown> | null, key: string) => (typeof body?.[key] === "string" ? (body[key] as string) : "");

/**
 * POST /api/takedown { postId, name, contact, relation, reason } — a request to take a post down, passed on to the
 * backend, which checks it and tells the editors. 201 when stored; otherwise the backend's message (422, 404, 429).
 * There is nowhere to store it without the backend: 503 with the contact address instead.
 */
export async function POST(req: NextRequest) {
  if (!process.env.BACKEND_URL) {
    return NextResponse.json(
      {
        error: SITE.contactEmail
          ? `Chưa gửi được yêu cầu qua biểu mẫu. Vui lòng gửi email tới ${SITE.contactEmail}.`
          : "Chưa gửi được yêu cầu qua biểu mẫu, vui lòng thử lại sau.",
      },
      { status: 503 },
    );
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const input = {
    postId: field(body, "postId"),
    name: field(body, "name"),
    contact: field(body, "contact"),
    relation: field(body, "relation"),
    reason: field(body, "reason"),
  };
  try {
    const res = await submitTakedown(input, clientIp(req.headers));
    if (res.status === 201) return NextResponse.json({ ok: true }, { status: 201 });
    const status = [404, 422, 429].includes(res.status) ? res.status : 502;
    return NextResponse.json({ error: res.error ?? "Chưa gửi được yêu cầu, vui lòng thử lại sau" }, { status });
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ error: "Chưa gửi được yêu cầu, vui lòng thử lại sau" }, { status: 502 });
  }
}
