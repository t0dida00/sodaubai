import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";

/** Shown when the data source fails; the UI shows it with a retry button. */
export const DATA_ERROR_MESSAGE = "Không tải được dữ liệu, vui lòng thử lại sau";

/**
 * Logs a data source failure and answers the `{ error }` JSON the UI expects (lib/api.ts), never an HTML page.
 * Errors Next.js throws internally (e.g. to bail out of prerendering when searchParams are read) are re-thrown.
 */
export function dataErrorResponse(error: unknown) {
  unstable_rethrow(error);
  console.error(error);
  return NextResponse.json({ error: DATA_ERROR_MESSAGE }, { status: 502 });
}
