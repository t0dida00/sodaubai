import { NextResponse } from "next/server";
import { dataErrorResponse } from "@/server/api-error";
import { getMeta } from "@/server/posts";

export async function GET() {
  try {
    return NextResponse.json(await getMeta());
  } catch (error) {
    return dataErrorResponse(error);
  }
}
