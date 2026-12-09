import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { BotAccount } from "@/types/admin";
import { LoadError } from "../admin-page";
import { BotManager } from "./bot-manager";

export async function BotsContent() {
  const { token } = await getEditor();
  let bots: BotAccount[];
  try {
    bots = await adminApi.listBots(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load accounts" message={error.message} retryHref="/admin/bots" />;
  }
  return <BotManager bots={bots} />;
}
