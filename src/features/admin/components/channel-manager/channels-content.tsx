import { Section } from "@/components/ui/section";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { BotAccount, Channel, NewsSource, SettingsResponse } from "@/types/admin";
import { LoadError } from "../admin-page";
import { NewsSourceManager } from "../news-source-manager";
import { ChannelManager } from "./channel-manager";

/**
 * Loads both kinds of channel: source channels (groups the originals are crawled from, with the default crawl interval
 * prefilled in their add form, and the crawler accounts one can be assigned to) and news sources (sites the AI searches for reputable articles).
 */
export async function ChannelsContent() {
  const { token } = await getEditor();
  let data: [Channel[], NewsSource[], SettingsResponse, BotAccount[]];
  try {
    data = await Promise.all([
      adminApi.listChannels(token),
      adminApi.listNewsSources(token),
      adminApi.getSettings(token),
      adminApi.listBots(token),
    ]);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load channels" message={error.message} retryHref="/admin/channels" />;
  }
  const [channels, sources, settings, bots] = data;
  return (
    <>
      <Section title="Source channels" className="mt-6">
        <p className="mt-1 text-sm text-muted">
          Facebook groups, pages and profiles the crawler follows to collect original posts. A paused channel is skipped by the crawler and hidden from
          the public site; its posts are kept.
        </p>
        <ChannelManager channels={channels} bots={bots} defaultInterval={settings.defaultCrawlIntervalMinutes} />
      </Section>
      <Section title="News sites" className="mt-10">
        <p className="mt-1 text-sm text-muted">
          Reputable news sites the AI searches to verify an incident. Articles it finds are still reviewed by an editor before they show in
          the post&apos;s news sources.
        </p>
        <NewsSourceManager sources={sources} />
      </Section>
    </>
  );
}
