import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { SettingsResponse } from "@/types/admin";
import { LoadError } from "../admin-page";
import { SettingsForm } from "./settings-form";

export async function SettingsContent() {
  const { token } = await getEditor();
  let settings: SettingsResponse;
  try {
    settings = await adminApi.getSettings(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load settings" message={error.message} retryHref="/admin/settings" />;
  }
  // Remount after a save so the form starts again from the saved values
  return <SettingsForm key={JSON.stringify(settings)} settings={settings} />;
}
