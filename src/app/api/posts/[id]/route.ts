import { NextResponse } from "next/server";
import { dataErrorResponse } from "@/server/api-error";
import { getPost } from "@/server/posts";

export async function GET(_request: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  try {
    const post = await getPost(id);
    if (!post) {
      return NextResponse.json({ error: "Không tìm thấy bài đăng" }, { status: 404 });
    }
    return NextResponse.json(post);
  } catch (error) {
    return dataErrorResponse(error);
  }
}
