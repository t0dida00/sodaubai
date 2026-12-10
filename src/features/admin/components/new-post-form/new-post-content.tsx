import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { Channel, Topic } from "@/types/admin";
import { LoadError } from "../admin-page";
import { NewPostForm } from "./new-post-form";

/** Loads the channels to choose from (every channel, paused ones too: a post can come from any of them). */
export async function NewPostContent({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await getEditor();
  let channels: Channel[];
  // The topics editors added are loaded on their own, so a backend that cannot list them still lets a
  // post be written with the built-in topics (see review-page.tsx)
  const topics = adminApi.listTopics(token).catch(() => [] as Topic[]);
  try {
    channels = await adminApi.listChannels(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load channels" message={error.message} retryHref="/admin/posts/new" />;
  }
  // From "Create post" on a suggested post: the link comes filled in
  const url = (await searchParams)?.url;
  return (
    <NewPostForm
      channels={channels}
      customTopics={await topics}
      defaultUrl={typeof url === "string" && /^https?:\/\//.test(url) ? url : undefined}
    />
  );
}
