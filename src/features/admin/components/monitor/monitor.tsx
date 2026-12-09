import { ArrowUpRightIcon, ClockCounterClockwiseIcon, PulseIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Section } from "@/components/ui/section";
import { State } from "@/components/ui/state";
import { CRAWL_OUTCOME_LABEL, MONITOR_TABS, SYSTEM_ACTOR } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type {
  ActivityCategory,
  ActivityEntry,
  ActivityLog,
  ChannelCrawls,
  CrawlLog,
  CrawlLogEntry,
  CrawlOutcome,
} from "@/types/admin";
import { BotStatusBadge, Pill, StateBadge, type Tone } from "../marks";
import { describeActivity } from "./describe";
import { LogTraceButton } from "./log-trace";

export type MonitorTab = (typeof MONITOR_TABS)[number]["value"];

/** What the Monitor shows: a tab, its page and, on the crawl log, its filters. */
export interface MonitorView {
  tab: MonitorTab;
  page: number;
  status?: CrawlOutcome;
  group?: string;
}

/** URL of a Monitor view: its page (/admin/monitor/<tab>), with the page number and filters when not the defaults. */
export function monitorHref({ tab, page = 1, status, group }: Partial<MonitorView> & { tab: MonitorTab }) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (group) params.set("group", group);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/admin/monitor/${tab}${query ? `?${query}` : ""}`;
}

/* ---------- Crawl log ---------- */

const OUTCOME_TONE: Record<CrawlOutcome, Tone> = { succeeded: "ok", running: "warn", failed: "danger", interrupted: "danger" };

export function CrawlOutcomeBadge({ status }: { status: CrawlOutcome }) {
  return <Pill tone={OUTCOME_TONE[status]}>{CRAWL_OUTCOME_LABEL[status]}</Pill>;
}

/** "42 s", "3 min 5 s". */
export function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes} min ${rest} s` : `${minutes} min`;
}

const posts = (found: number, added: number) => `${found} read · ${added} new`;

function Time({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="tabular-nums text-muted">
      {formatDateTime(iso)}
    </time>
  );
}

/**
 * The crawl log: every channel with its account and last crawl, then every crawl, newest first, filterable by outcome
 * and channel.
 */
export function CrawlLogView({ data, view }: { data: CrawlLog; view: MonitorView }) {
  const filtered = data.channels.find((c) => c.id === view.group);
  return (
    <>
      <Section title="Channels" className="mt-6">
        <DataTable
          label="Last crawl of each channel"
          columns={CHANNEL_COLUMNS}
          rows={data.channels}
          rowKey={(c) => c.id}
          empty={<p className="mt-3 text-sm text-muted">No channels yet.</p>}
          minWidth={900}
          className="mt-1"
        />
      </Section>

      <Section title="Crawl history" className="mt-10">
        <RecentNote shown={data.items.length} total={data.total}>
          <LogTraceButton source={{ kind: "crawl", status: view.status, group: view.group }} total={data.total} title="Crawl history" />
        </RecentNote>
        <nav aria-label="Filter by outcome" className="mt-3 flex flex-wrap items-center gap-2">
          {[undefined, ...(Object.keys(CRAWL_OUTCOME_LABEL) as CrawlOutcome[])].map((status) => {
            const active = status === view.status;
            return (
              <Link
                key={status ?? "all"}
                href={monitorHref({ tab: "crawl", status, group: view.group })}
                aria-current={active ? "true" : undefined}
                className={`rounded-full border px-3 py-1 text-[13px] focus-visible:outline-2 focus-visible:outline-brand ${
                  active ? "border-ink bg-ink font-semibold text-white" : "border-line-strong text-muted hover:border-ink hover:text-ink"
                }`}
              >
                {status ? CRAWL_OUTCOME_LABEL[status] : "All"}
              </Link>
            );
          })}
          {view.group && (
            <Link
              href={monitorHref({ tab: "crawl", status: view.status })}
              className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[13px] text-ink hover:bg-line"
            >
              Channel: {filtered?.name ?? view.group}
              <XIcon size={12} aria-hidden />
              <span className="sr-only">(clear channel filter)</span>
            </Link>
          )}
        </nav>
        <DataTable
          label="Crawl history"
          columns={CRAWL_COLUMNS}
          rows={data.items}
          rowKey={(c) => c.id}
          empty={
            <State
              icon={<PulseIcon size={28} className="text-muted" />}
              title="No crawls yet"
              text={view.status || view.group ? "No crawl matches the filters." : "Every crawl of a channel will show here."}
            />
          }
          minWidth={1000}
          className="mt-3"
        />
      </Section>
    </>
  );
}

function ChannelName({ channel }: { channel: { id: string; name: string; url: string } }) {
  return (
    <div className="min-w-0">
      <Link href={monitorHref({ tab: "crawl", group: channel.id })} className="font-semibold text-ink hover:text-brand-dark hover:underline">
        {channel.name}
      </Link>
      {channel.url && (
        <a
          href={channel.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-1.5 inline-flex items-center text-muted hover:text-brand-dark"
          aria-label={`Open ${channel.name}`}
        >
          <ArrowUpRightIcon size={12} aria-hidden />
        </a>
      )}
    </div>
  );
}

const CHANNEL_COLUMNS: Column<ChannelCrawls>[] = [
  {
    key: "channel",
    header: "Channel",
    cell: (c) => (
      <div>
        <ChannelName channel={c} />
        {!c.active && <p className="text-[13px] text-muted">Paused</p>}
      </div>
    ),
  },
  {
    key: "bot",
    header: "Bot account",
    className: "w-[200px]",
    cell: (c) =>
      c.bot ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-ink">{c.bot.label}</span>
          {c.botStatus && <BotStatusBadge status={c.botStatus} />}
        </div>
      ) : (
        <span className="text-muted">No bot assigned</span>
      ),
  },
  {
    key: "lastCrawledAt",
    header: "Last successful crawl",
    className: "w-[190px] whitespace-nowrap",
    cell: (c) => (c.lastCrawledAt ? <Time iso={c.lastCrawledAt} /> : <span className="text-muted">Never</span>),
  },
  {
    key: "lastCrawl",
    header: "Last attempt",
    className: "w-[300px]",
    cell: (c) =>
      c.lastCrawl ? (
        <div className="text-[13px]">
          <div className="flex flex-wrap items-center gap-2">
            <CrawlOutcomeBadge status={c.lastCrawl.status} />
            <Time iso={c.lastCrawl.startedAt} />
          </div>
          {c.lastCrawl.status === "succeeded" && <p className="mt-1 text-muted">{posts(c.lastCrawl.found, c.lastCrawl.new)}</p>}
          {c.lastCrawl.message && <p className="mt-1 text-danger">{c.lastCrawl.message}</p>}
        </div>
      ) : (
        <span className="text-muted">Never crawled</span>
      ),
  },
];

const CRAWL_COLUMNS: Column<CrawlLogEntry>[] = [
  { key: "startedAt", header: "Time", className: "w-[150px] whitespace-nowrap", cell: (c) => <Time iso={c.startedAt} /> },
  {
    key: "channel",
    header: "Channel",
    cell: (c) => (c.channel ? <ChannelName channel={c.channel} /> : <span className="text-muted">Channel deleted</span>),
  },
  {
    key: "bot",
    header: "Bot account",
    className: "w-[160px]",
    cell: (c) => (c.bot ? <span className="text-ink">{c.bot.label}</span> : <span className="text-muted">—</span>),
  },
  {
    key: "posts",
    header: "Posts",
    className: "w-[150px]",
    cell: (c) =>
      c.status === "succeeded" ? (
        <div className="tabular-nums">
          <p className="text-ink">{c.found} read</p>
          <p className={c.new ? "font-semibold text-brand-dark" : "text-muted"}>{c.new} new</p>
        </div>
      ) : (
        <span className="text-muted">—</span>
      ),
  },
  {
    key: "duration",
    header: "Duration",
    className: "w-[120px] whitespace-nowrap",
    cell: (c) => <span className="tabular-nums text-muted">{c.durationSeconds === null ? "—" : formatDuration(c.durationSeconds)}</span>,
  },
  {
    key: "status",
    header: "Outcome",
    className: "w-[260px]",
    cell: (c) => (
      <div>
        <CrawlOutcomeBadge status={c.status} />
        {c.message && <p className="mt-1 text-[13px] text-danger">{c.message}</p>}
      </div>
    ),
  },
];

/* ---------- Activity log ---------- */

/** What an action was on: the post (with its current state), or the channel, account or news site. */
function Subject({ entry }: { entry: ActivityEntry }) {
  if (entry.post) {
    if (!entry.post.title) return <span className="text-muted">Post deleted ({entry.post.id})</span>;
    return (
      <div className="min-w-0">
        <Link href={`/admin/posts/${entry.post.id}`} className="line-clamp-2 text-ink hover:text-brand-dark hover:underline">
          {entry.post.title}
        </Link>
        {entry.post.state && (
          <p className="mt-1">
            <span className="sr-only">Current state: </span>
            <StateBadge state={entry.post.state} />
          </p>
        )}
      </div>
    );
  }
  if (entry.target) return <span className="text-ink">{entry.target}</span>;
  if (entry.action === "settings") return <span className="text-muted">General settings</span>;
  return <span className="text-muted">Deleted</span>;
}

const ACTIVITY_COLUMNS: Column<ActivityEntry>[] = [
  { key: "at", header: "Time", className: "w-[150px] whitespace-nowrap", cell: (e) => <Time iso={e.at} /> },
  {
    key: "editor",
    header: "By",
    className: "w-[150px]",
    cell: (e) => <span className={e.editor ? "text-ink" : "text-muted"}>{e.editor || SYSTEM_ACTOR}</span>,
  },
  { key: "action", header: "Action", className: "min-w-[240px]", cell: (e) => <span className="text-ink">{describeActivity(e)}</span> },
  { key: "subject", header: "On", className: "min-w-[240px]", cell: (e) => <Subject entry={e} /> },
];

const ACTIVITY_EMPTY: Record<ActivityCategory, string> = {
  posts: "Publishing, rejecting, editing and taking posts down will show here.",
  takedowns: "Revoke requests done or dismissed will show here.",
  settings: "Changes to settings, channels, bot accounts and news sites will show here.",
};

/** One group of the activity log, newest first. */
export function ActivityLogView({ data, category }: { data: ActivityLog; category: ActivityCategory }) {
  const title = MONITOR_TABS.find((t) => t.value === category)?.label ?? "Activity log";
  return (
    <>
      <RecentNote shown={data.items.length} total={data.total}>
        <LogTraceButton source={{ kind: "activity", category }} total={data.total} title={title} />
      </RecentNote>
      <DataTable
        label="Activity log"
        columns={ACTIVITY_COLUMNS}
        rows={data.items}
        rowKey={(e) => e.id}
        empty={
          <State
            icon={<ClockCounterClockwiseIcon size={28} className="text-muted" />}
            title="No actions yet"
            text={ACTIVITY_EMPTY[category]}
          />
        }
        minWidth={900}
        className="mt-4"
      />
    </>
  );
}

/** "Latest 20 of 345 entries", and the way to the whole log. */
function RecentNote({ shown, total, children }: { shown: number; total: number; children: ReactNode }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[13px] text-muted">
        {total === 0 ? "No entries yet." : `Latest ${shown}${total > shown ? ` of ${total}` : ""} entries.`}
      </p>
      {children}
    </div>
  );
}

export { describeActivity };
