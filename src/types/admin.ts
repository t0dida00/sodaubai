/*
 * Types of the admin API (`/api/v1/admin/*` on the Go backend: internal/review, dashboard, channel, bot, automation,
 * setting).
 * Only server code calls that API; components receive these as props.
 */
import type { MediaItem, PostDetail, VerifiedLink, VerifyStatus } from "./post";

/** Review state of a post: only `published` posts are public. */
export type AdminState = "draft" | "published" | "rejected" | "removed";

/** Where a post comes from: crawled and analyzed by the AI, or typed in by an editor. */
export type PostOrigin = "ai" | "manual";

export interface Editor {
  id: number;
  email: string;
  name: string;
}

export interface AdminSession {
  token: string;
  expiresAt: string;
  editor: Editor;
}

/** A post as listed in the admin queue. */
/** Whether a post is drama or breaking news, as judged by the classifier; "unknown" while it has not been judged. */
export type Relevance = "relevant" | "irrelevant" | "unknown";

/** Why a post can be taken down (`REMOVAL_REASON_LABEL`). */
export type RemovalReason = "request" | "false" | "privacy" | "legal" | "duplicate" | "other";

/** Why a post was taken down; `reason` is "" only in a form that has not chosen one yet. */
export interface Removal {
  reason: RemovalReason | "";
  note: string;
}

export interface AdminPostSummary {
  id: string;
  state: AdminState;
  /** Why the post was taken down; only on taken-down posts. */
  removal?: Removal;
  /** When a crawled draft will be rejected by the backend if no editor acts on it; absent for other posts. */
  expiresAt?: string;
  postedAt: string;
  updatedAt: string;
  subject: { name: string; kind: string } | null;
  location: string;
  summary: string;
  tags: string[];
  categories: string[];
  status: VerifyStatus;
  group: string;
  relevance: Relevance;
  /** People, shops and organizations the post is about, as the analysis found them; empty when it found none. */
  participants: string[];
  /** Name of the person or page that wrote the post; "" when unknown. For editors only, never public. */
  author: string;
  /** How many other posts repeat this one's content (they are not listed). */
  duplicates: number;
  /** Address of the original post; "" when a manual post has none. */
  url: string;
  origin: PostOrigin;
}

export interface AdminPostList {
  items: AdminPostSummary[];
  /** Posts in the requested state, across all pages. */
  total: number;
  page: number;
  pageSize: number;
  /** Number of posts in every state, for the tabs. */
  counts: Record<AdminState, number>;
  /**
   * Review queue only: crawled drafts the backend will reject within `EXPIRING_WITHIN_HOURS` unless an editor acts,
   * by label and whatever the filters.
   */
  expiringDrafts?: Record<Relevance, number>;
}

/** Media of a post, as crawled. The backend still sends an unused `redaction` state; nothing is blurred any more. */
export type AdminMediaItem = MediaItem;

/**
 * One action on a post; `details` depends on `action`. `editor` is "" when the backend did it by itself: a crawled
 * draft nobody handled within 24 hours is rejected that way (`details.auto`).
 */
export type AuditEntry = { editor: string; at: string } & (
  | { action: "update"; details: { fields: string[] } }
  | { action: "state"; details: { from: AdminState; to: AdminState; auto?: boolean; via?: string; reason?: RemovalReason; note?: string } }
  | { action: "links"; details: { count: number } }
  | { action: "create"; details: { origin: PostOrigin } }
  | { action: "takedown"; details: { status: TakedownStatus } }
);

/** Everything an editor needs to review a post. */
export interface AdminPost extends Omit<PostDetail, "media" | "publishedAt"> {
  state: AdminState;
  origin: PostOrigin;
  createdAt: string;
  updatedAt: string;
  /** When it was published; null while it is a draft, so it narrows PostDetail's own publishedAt. */
  publishedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  media: AdminMediaItem[];
  /** Name of the person or page that wrote the post; "" when unknown. For editors only, never public. */
  author: string;
  /** People, shops and organizations the post is about, as the analysis found them (not editable, not public). */
  participants: string[];
  /** States the post can move to from its current one. */
  allowedStates: AdminState[];
  /** Newest first. */
  history: AuditEntry[];
  /** Why the post was taken down; only while it is. */
  removal?: Removal;
}

/** Editable fields of a post; every field is replaced. The text is not editable: posts are published as crawled. */
export interface PostUpdate {
  subject: { name: string; kind: string } | null;
  location: string;
  summary: string;
  tags: string[];
  categories: string[];
  status: VerifyStatus;
}

/** A news link as sent to the API; a missing date is sent as null so the backend answers "Link N cần có ngày đăng". */
export type LinkInput = Omit<VerifiedLink, "publishedAt"> & { publishedAt: string | null };

/** A post typed in by an editor; it becomes a draft and goes through the normal review. */
export interface NewPostInput {
  groupId: string;
  url: string;
  /** null when empty, so the backend answers with its own message. */
  postedAt: string | null;
  /** The original post's text as pasted; published as is. */
  content: string;
  summary: string;
  location: string;
  categories: string[];
  /** One per category: its label (topics and tags are one thing). */
  tags: string[];
}

/** A value and how often it occurs (hot topics, tags). */
export interface ValueCount {
  value: string;
  count: number;
}

/** A subject of the published posts (the first name of one naming several), with the views of the posts about it. */
export interface KeywordViews {
  keyword: string;
  views: number;
}

/** Status of a crawler account: `checkpoint` and `error` are set by the crawler, editors only pause or activate. */
export type BotStatus = "active" | "paused" | "checkpoint" | "error";

export interface Dashboard {
  periodDays: number;
  /** Posts by state, plus `total`. */
  posts: Record<AdminState | "total", number>;
  publishedInPeriod: number;
  channels: { active: number; total: number };
  bots: Partial<Record<BotStatus, number>>;
  workers: { online: number; total: number };
  automationEnabled: boolean;
  /** Newest drafts first. */
  reviewQueue: AdminPostSummary[];
  /** Crawled drafts the backend will reject within `EXPIRING_WITHIN_HOURS` unless an editor acts, by label. */
  expiringDrafts: Record<Relevance, number>;
  hotTopics: ValueCount[];
  hotTags: ValueCount[];
  /** The subjects of the posts viewed the most in the period (post page views, not searches). */
  hotKeywords: KeywordViews[];
  /** One entry per day in Vietnam time, oldest first, today last (14 days). */
  trend: DayActivity[];
}

export interface DayActivity {
  /** yyyy-mm-dd */
  date: string;
  /** Posts that entered the review queue that day (crawled, or typed in). */
  newPosts: number;
  published: number;
  searches: number;
  /** Views of the public post pages that day. */
  views: number;
}

/** A tracked group ("kênh nguồn"): where the crawler fetches original posts. */
/** How a channel's crawl is going: what the admin shell follows to show its progress toast. */
export type CrawlStatus = Pick<Channel, "id" | "name" | "crawlState" | "lastCrawl">;

export interface Channel {
  id: string;
  platform: string;
  externalId: string | null;
  name: string;
  /** The channel's page; "" when it has none (the link is optional). */
  url: string;
  logo: string | null;
  /** Our own copy of the avatar, used when `logo`'s address stops working. */
  fallbackLogo?: string;
  members: number;
  active: boolean;
  crawlIntervalMinutes: number;
  lastCrawledAt: string | null;
  createdAt: string;
  posts: { draft: number; published: number; total: number };
  /** The crawler account that reads this channel; null when none is assigned. */
  bot: { id: number; label: string; status: BotStatus } | null;
  /** "running" while the crawler reads the channel, "queued" while a crawl asked with "Quét ngay" waits its turn. */
  crawlState: "queued" | "running" | null;
  /** Outcome of the most recent finished crawl; `new` = posts stored as drafts, `message` = why it failed. */
  lastCrawl: { status: "succeeded" | "failed"; new: number; message: string | null; finishedAt: string } | null;
}

export interface ChannelInput {
  name: string;
  url: string;
  externalId: string;
  members: number;
  crawlIntervalMinutes: number;
  active: boolean;
  /** A crawler account, or null for none. */
  botId: number | null;
}

/** One channel of a CSV import (a line of the file); `bot` is a crawler account's name, "" for none. */
export interface ChannelImportRow {
  line: number;
  name: string;
  url: string;
  externalId: string;
  members: number;
  /** 0 for the default (60). */
  crawlIntervalMinutes: number;
  bot: string;
}

/** Why a line of an import was refused. */
export interface ImportRowError {
  line: number;
  message: string;
}

/** One news site of a CSV import (a line of the file). */
export interface NewsSourceImportRow {
  line: number;
  name: string;
  domain: string;
  active: boolean;
}

/** Outcome of a channel import: every channel created, or none and the reasons by line. */
export interface ChannelImportResult {
  created: number;
  errors: ImportRowError[];
}

/** Outcome of a news site import, as for channels. */
export type NewsSourceImportResult = ChannelImportResult;

/** A news site ("kênh báo chí") the AI searches for reputable articles about an incident. */
export interface NewsSource {
  id: number;
  name: string;
  /** Host without "www.", e.g. "vnexpress.net". */
  domain: string;
  active: boolean;
  createdAt: string;
  /** Verified links on this domain (or a subdomain). */
  links: number;
}

export interface NewsSourceInput {
  name: string;
  /** May be a full address: the backend reduces it to the domain. */
  domain: string;
  active: boolean;
}

/** A crawler account. Only the name of the secret on the crawler host is stored, never cookies or passwords. */
/** What "Check login" found: whether the account's stored session still works. */
export interface BotCheck {
  /** True only when the platform showed the account its own page. */
  loggedIn: boolean;
  /** The account's status after the check; unchanged while it is logged in. */
  status: BotStatus;
  /** What was found, in the editor's words. */
  message: string;
}

export interface BotAccount {
  id: number;
  /** The bot's own name in the admin. */
  label: string;
  /** The account's name or profile link on the platform; "" when not filled in. Never a credential. */
  account: string;
  platform: string;
  secretRef: string;
  status: BotStatus;
  statusMessage: string | null;
  statusChangedAt: string;
  lastUsedAt: string | null;
  createdAt: string;
  /** Last change by an editor or by the crawler. */
  updatedAt: string;
}

export interface BotInput {
  label: string;
  account: string;
  secretRef: string;
  /** Ignored on create (new accounts start paused). */
  status: "active" | "paused";
}

/** One account of a CSV import (a line of the file). Imported accounts start paused. */
export interface BotImportRow {
  line: number;
  label: string;
  account: string;
  secretRef: string;
}

/** Outcome of an account import: every account created, or none and the reasons by line. */
export interface BotImportResult {
  created: number;
  errors: ImportRowError[];
}

export type WorkerKind = "crawler" | "analyzer" | "media";
export type RunKind = "crawl" | "analyze" | "media";
export type RunStatus = "running" | "succeeded" | "failed" | "skipped";

export interface Worker {
  id: string;
  kind: WorkerKind;
  version: string;
  startedAt: string;
  lastSeenAt: string;
  online: boolean;
}

export interface RunStats {
  succeeded: number;
  failed: number;
  running: number;
  skipped: number;
  /** Items handled by successful runs: posts fetched, drafts created, media blurred. */
  items: number;
}

export interface AutomationRun {
  id: number;
  kind: RunKind;
  status: RunStatus;
  group: string | null;
  postId: string | null;
  bot: string | null;
  items: number;
  message: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface AutomationOverview {
  enabled: boolean;
  crawlEnabled: boolean;
  model: string;
  workers: Worker[];
  last24h: Record<RunKind, RunStats>;
  /** Newest first. */
  runs: AutomationRun[];
}

export interface Settings {
  automationEnabled: boolean;
  crawlEnabled: boolean;
  hfModel: string;
  defaultCrawlIntervalMinutes: number;
  searchLogRetentionDays: number;
  /** Telegram notifications to the editors on or off (they also need a token and a chat id). */
  telegramEnabled: boolean;
  /** Chat or group the notifications go to, e.g. "-1001234567890"; "" when not set. */
  telegramChatId: string;
  /** Public address of the site, for links in notifications; "" when not set. */
  siteUrl: string;
  /**
   * The platforms a suggested link may be read from with "Check" on a post request. A link on any other site is
   * refused before a browser is opened, so the editor is told at once instead of waiting out a fetch.
   */
  checkPlatforms: CheckPlatform[];
}

/** The platforms the crawler can read; the same list as the backend's setting.Platforms. */
export const CHECK_PLATFORMS = ["facebook", "threads"] as const;
export type CheckPlatform = (typeof CHECK_PLATFORMS)[number];

/** What each platform is called in the admin. */
export const CHECK_PLATFORM_LABEL: Record<CheckPlatform, string> = {
  facebook: "Facebook",
  threads: "Threads",
};

export interface SettingsResponse extends Settings {
  updatedAt: string | null;
  /** Whether a Telegram bot token is saved; the token itself never leaves the backend. */
  telegramTokenSet: boolean;
}

/** How the person asking for a takedown relates to the post. */
export type TakedownRelation = "named" | "representative" | "other";
export type TakedownStatus = "open" | "done" | "dismissed";

/** A request to take a published post down, sent from the post's public page. */
export interface TakedownRequest {
  id: number;
  /** "" when the post was deleted since. */
  postId: string;
  postTitle: string;
  /** The post's current state; "" when deleted. */
  postState: AdminState | "";
  name: string;
  /** Email or phone, as typed. */
  contact: string;
  relation: TakedownRelation;
  reason: string;
  status: TakedownStatus;
  /** The editor's note. */
  note: string;
  createdAt: string;
  handledAt: string | null;
  /** Name of the editor who handled it; "" while open. */
  handledBy: string;
}

export interface TakedownList {
  items: TakedownRequest[];
  counts: Record<TakedownStatus, number>;
}

/** Where a post suggested by the public stands ("Post requests"). */
export type PostRequestStatus = "open" | "done" | "dismissed";

/** A post suggested from the public site ("Đề xuất vụ việc"): a link, and an optional note, name and email. */
export interface PostRequest {
  id: number;
  url: string;
  note: string;
  name: string;
  email: string;
  status: PostRequestStatus;
  createdAt: string;
  handledAt: string | null;
  /** The editor who handled it; "" while open, or when the system dismissed it. */
  handledBy: string;
  /** When an open request is dismissed by the system; null once handled. */
  expiresAt: string | null;
  /** How the background read of this link is going: "" when none was asked for. */
  checkState: "" | "queued" | "running";
  /** When the last read ended; null when none has. */
  checkedAt: string | null;
  /** What the last read said when it failed; "" when it worked. */
  checkError: string;
  /** The draft the last read made; "" when it made none. */
  postId: string;
}

export interface PostRequestList {
  items: PostRequest[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<PostRequestStatus, number>;
  /** How many open requests "Check all" would read: those not waiting, being read, or read once. Every page, not this one. */
  checkable: number;
}


/* Monitor (/admin/monitor): the crawl log and the activity log, read only. */

/** A crawl's outcome; "interrupted": still marked running long after it started (the crawler stopped mid-crawl). */
export type CrawlOutcome = "running" | "succeeded" | "failed" | "interrupted";

/** One crawl of a channel. `channel` / `bot` are null when they were deleted since. */
export interface CrawlLogEntry {
  id: number;
  status: CrawlOutcome;
  startedAt: string;
  finishedAt: string | null;
  /** Null while running. */
  durationSeconds: number | null;
  channel: { id: string; name: string; url: string } | null;
  bot: { id: number; label: string } | null;
  /** Today's posts read in the feed, and how many of them were new (stored as drafts). */
  found: number;
  new: number;
  /** Why it failed. */
  message: string | null;
}

/** A channel with its account and its most recent crawl. */
export interface ChannelCrawls {
  id: string;
  name: string;
  url: string;
  active: boolean;
  bot: { id: number; label: string } | null;
  /** "" when no account is assigned. */
  botStatus: BotStatus | "";
  /** Last successful crawl. */
  lastCrawledAt: string | null;
  /** Last attempt, whatever its outcome; null when never crawled. */
  lastCrawl: { status: CrawlOutcome; startedAt: string; found: number; new: number; message: string | null } | null;
}

export interface CrawlLog {
  items: CrawlLogEntry[];
  total: number;
  page: number;
  pageSize: number;
  channels: ChannelCrawls[];
}

/** Activity log groups: actions on posts, takedown requests handled, settings with channels, accounts and news sites. */
export type ActivityCategory = "posts" | "takedowns" | "settings";

/** One action of an editor, or of the system (`editor` ""). Post actions have the post history's shape. */
export type ActivityEntry = {
  id: number;
  at: string;
  editor: string;
  category: ActivityCategory;
  /** The post the action was on; title and state are "" when it was deleted since. */
  post: { id: string; title: string; state: AdminState | "" } | null;
  /** The channel, account or news site of a settings action; "" otherwise. */
  target: string;
  /** What the action did (a key of ACTIVITY_KIND_LABEL for its category): the log's "status". */
  kind: string;
} & (
  | AuditEntry
  | { action: "settings"; details: { fields: string[] } }
  | { action: "channel.create" | "channel.update"; details: { channel: string; active?: boolean; url?: string } }
  | { action: "bot.create" | "bot.update"; details: { bot: number; status?: BotStatus } }
  | { action: "news_source.create" | "news_source.update"; details: { source: number; domain?: string; active?: boolean } }
);

export interface ActivityLog {
  items: ActivityEntry[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<ActivityCategory, number>;
}

/** A topic a post can belong to: the value stored on the post and the Vietnamese name shown for it. */
export interface Topic {
  value: string;
  label: string;
}
