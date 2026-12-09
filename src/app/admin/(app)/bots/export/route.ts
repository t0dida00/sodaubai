import { adminApi } from "@/server/admin-api";
import { passDownload } from "@/server/admin-download";

/**
 * GET /admin/bots/export — the crawler accounts as a CSV file built by the backend (label, account, secret_ref,
 * status, status_message, last_used_at, created_at), for a logged-in editor; without a session, the login page.
 * It holds no credential: only names.
 */
export function GET(req: Request) {
  return passDownload(req, (token) => adminApi.exportBots(token));
}
