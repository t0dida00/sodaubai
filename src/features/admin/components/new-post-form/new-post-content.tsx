import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { Channel } from "@/types/admin";
import { LoadError } from "../admin-page";
import { NewPostForm } from "./new-post-form";

/** Loads the channels to choose from (every channel, paused ones too: a post can come from any of them). */
export async function NewPostContent() {
  const { token } = await getEditor();
  let channels: Channel[];
  try {
    channels = await adminApi.listChannels(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load channels" message={error.message} retryHref="/admin/posts/new" />;
  }
  return <NewPostForm channels={channels} />;
}
