import { NextResponse } from "next/server";
import { AdminApiError } from "./admin-api";
import { LOGIN_PATH, getSessionToken } from "./admin-session";

/** The headers of a backend file passed on to the browser; anything else the backend sent is dropped. */
const PASSED_HEADERS = ["content-type", "content-disposition"];

/**
 * A route handler's answer with a file the backend builds (a CSV export), for a logged-in editor: the backend's
 * file as it is, streamed. Without a session, or once it has expired, the login page; on a refused request
 * (bad filters) or an unreachable backend, `{ error }` with the backend's message.
 */
export async function passDownload(req: Request, fetchFile: (token: string) => Promise<Response>): Promise<Response> {
  const token = await getSessionToken();
  // A relative address: behind the proxy, req.url names the container (0.0.0.0:3000), not the site
  const login = () => new Response(null, { status: 307, headers: { location: LOGIN_PATH } });
  if (!token) return login();
  try {
    const file = await fetchFile(token);
    const headers = new Headers({ "cache-control": "no-store" });
    for (const name of PASSED_HEADERS) {
      const value = file.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(file.body, { headers });
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 401) return login();
    if (error instanceof AdminApiError) return NextResponse.json({ error: error.message }, { status: error.status === 422 ? 422 : 502 });
    throw error;
  }
}
