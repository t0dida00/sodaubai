import type { Category, SortOrder, TimeRange, VerifyStatus } from "@/types/post";
import type { ActivityCategory, AdminState, BotStatus, CrawlOutcome, PostOrigin, Relevance, RunKind, RunStatus, WorkerKind } from "@/types/admin";

import { CATEGORY_LIST } from "./categories";

/** Shown as who did it, for an action the backend took by itself (history entries without an editor). */
export const SYSTEM_ACTOR = "System";

/** Hours a crawled draft waits for an editor before the backend rejects it by itself (`review.DraftPatience`). */
export const DRAFT_PATIENCE_HOURS = 24;

/** How soon before its automatic rejection a draft is called out (`review.ExpiringWithin`). */
export const EXPIRING_WITHIN_HOURS = 4;

/** How the person asking for a takedown relates to the post, as the public form (Vietnamese) words it. */
export const TAKEDOWN_RELATION_LABEL = {
  named: "Tôi là người được nêu tên trong bài",
  representative: "Tôi đại diện cho người hoặc tổ chức được nêu tên",
  other: "Khác",
} as const;

/** The same, as the admin (English) shows it. */
export const TAKEDOWN_RELATION_ADMIN_LABEL: Record<keyof typeof TAKEDOWN_RELATION_LABEL, string> = {
  named: "Named in the post",
  representative: "Represents the person or organization named",
  other: "Other",
};

/** Status of a takedown request in the admin. */
export const TAKEDOWN_STATUS_LABEL = { open: "Open", done: "Done", dismissed: "Dismissed" } as const;

/** Where a post suggested by the public stands ("Post requests"), and the change each status offers. */
export const POST_REQUEST_STATUS_LABEL = { open: "Open", done: "Done", dismissed: "Dismissed" } as const;
export const POST_REQUEST_ACTION_LABEL = { open: "Reopen", done: "Mark done", dismissed: "Dismiss" } as const;
export const POST_REQUEST_DONE_LABEL = { open: "Reopened", done: "Marked done", dismissed: "Dismissed" } as const;

/** Hours an open post suggestion waits before the system dismisses it (`postrequest.Patience`). */
export const POST_REQUEST_PATIENCE_HOURS = 24;
/** Days a handled post suggestion is kept (`postrequest.Retention`). */
export const POST_REQUEST_RETENTION_DAYS = 90;

/**
 * Why an editor takes a post down (`review.RemovalReasons`). Kept in Vietnamese, also in the admin: the reason is
 * the same wording the public side uses.
 */
export const REMOVAL_REASON_LABEL = {
  request: "Theo yêu cầu của người được nêu tên",
  false: "Thông tin sai sự thật",
  privacy: "Ảnh hưởng quyền riêng tư",
  legal: "Yêu cầu từ cơ quan chức năng",
  duplicate: "Trùng với bài khác",
  other: "Khác",
} as const;

/** Monitor: entries shown on a log's page (the newest), and entries loaded per step in its "all logs" view. */
/** Entries loaded per step while a Monitor log is scrolled. */
export const LOG_PAGE_SIZE = 50;

/** Days a handled takedown request is kept (`takedown.Retention`). */
export const TAKEDOWN_RETENTION_DAYS = 90;

/** Most keywords suggested on the home page (`MetaResponse.keywords`); the backend uses the same number. */
export const HOME_KEYWORDS = 5;

export const CATEGORIES: { value: Category; label: string }[] = [{ value: "all", label: "Tất cả" }, ...CATEGORY_LIST];

export const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: "today", label: "Hôm nay" },
  { value: "7d", label: "7 ngày qua" },
  { value: "30d", label: "30 ngày qua" },
  { value: "all", label: "Tất cả" },
];

export const SORT_ORDERS: {
  value: SortOrder;
  label: string;
  caption: string;
}[] = [
  { value: "newest", label: "Mới nhất", caption: "mới nhất trước" },
  { value: "oldest", label: "Cũ nhất", caption: "cũ nhất trước" },
];

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label])) as Record<Category, string>;

export const VERIFY_STATUSES: { value: VerifyStatus; label: string }[] = [
  { value: "unverified", label: "Unverified" },
  { value: "verified", label: "Verified" },
  { value: "responded", label: "Responded" },
];

/** Review states in the order the admin tabs show them. */
export const ADMIN_STATES: { value: AdminState; label: string }[] = [
  { value: "draft", label: "Pending review" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "removed", label: "Revoked" },
];

/**
 * Allowed review state changes, the same as the backend's (review.transitions in ../dramadar-backend), which checks
 * them again. The admin post page gets them per post as `allowedStates`; lists only have the state, so they use this.
 */
export const STATE_TRANSITIONS: Record<AdminState, AdminState[]> = {
  draft: ["rejected", "published"],
  rejected: ["draft"],
  published: ["removed"],
  removed: ["published"],
};

/** Button label for moving a post to each state. */
export const STATE_ACTION_LABEL: Record<AdminState, string> = {
  draft: "Back to review",
  published: "Publish",
  rejected: "Reject",
  removed: "Deny",
};

/** Toast shown once a post has moved to each state. */
export const STATE_DONE_LABEL: Record<AdminState, string> = {
  draft: "Post moved back to review",
  published: "Post published",
  rejected: "Post rejected",
  removed: "Post revoked",
};

/** Names of editable fields, for the edit history (severity/score: removed fields, still named in past entries). */
export const FIELD_LABEL: Record<string, string> = {
  subject: "subject",
  location: "location",
  summary: "title",
  content: "content",
  tags: "tags",
  categories: "topics",
  status: "verification",
  severity: "severity",
  score: "score",
};

export const VERIFY_STATUS_LABEL = Object.fromEntries(VERIFY_STATUSES.map((s) => [s.value, s.label])) as Record<
  VerifyStatus,
  string
>;
export const ADMIN_STATE_LABEL = Object.fromEntries(ADMIN_STATES.map((s) => [s.value, s.label])) as Record<
  AdminState,
  string
>;

/** Whether a post is drama or breaking news ("Relevance"); the wording was chosen by the product owner. */
export const RELEVANCE_LABEL: Record<Relevance, string> = {
  relevant: "Relevant",
  irrelevant: "Irrelevant",
  unknown: "Unknown",
};

/** How a post got in ("Source type"): crawled, or typed in by an editor. */
export const POST_ORIGIN_LABEL: Record<PostOrigin, string> = { ai: "Automation", manual: "Manual" };

/** Platforms original posts come from, recognised by the domain of the post's address. */
export const SOURCE_PLATFORMS: { label: string; domains: string[] }[] = [
  { label: "Facebook", domains: ["facebook.com", "fb.com", "fb.watch"] },
  { label: "Threads", domains: ["threads.com", "threads.net"] },
  { label: "X", domains: ["x.com", "twitter.com"] },
  { label: "Instagram", domains: ["instagram.com"] },
];

export const BOT_STATUS_LABEL: Record<BotStatus, string> = {
  active: "Active",
  paused: "Paused",
  checkpoint: "Checkpoint",
  error: "Error",
};

export const RUN_KIND_LABEL: Record<RunKind, string> = {
  crawl: "Crawl",
  analyze: "AI analysis",
  media: "Media blurring",
};

export const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
  skipped: "Skipped",
};

export const WORKER_KIND_LABEL: Record<WorkerKind, string> = {
  crawler: "Crawler",
  analyzer: "AI analysis",
  media: "Media processing",
};

/** Outcome of a crawl in the Monitor's crawl log. */
export const CRAWL_OUTCOME_LABEL: Record<CrawlOutcome, string> = {
  running: "Running",
  succeeded: "Succeeded",
  failed: "Failed",
  interrupted: "Interrupted",
};

/**
 * The logs of the Monitor, in display order: the crawl log, then the activity log by group. All four are on
 * /admin/monitor, each in a section whose id is its value; the sidebar's tree under "Monitor" jumps to them
 * (/admin/monitor#<value>).
 */
export const MONITOR_TABS = [
  {
    value: "crawl",
    label: "Crawl log",
    description: "Every crawl by the bots: time, channel, bot account, posts read and new posts, outcome.",
  },
  {
    value: "posts",
    label: "Post log",
    description: "Who published, rejected, edited, denied or republished which post, and when. “System” is automatic actions.",
  },
  { value: "takedowns", label: "Revoke log", description: "Revoke requests done or dismissed, by whom and when." },
  {
    value: "settings",
    label: "Settings log",
    description: "Changes to settings, channels, bot accounts and news sites.",
  },
] as const;

/** What an action of the activity log did (`monitor.Kinds`): the "status" each activity log is filtered by. */
export const ACTIVITY_KIND_LABEL: Record<ActivityCategory, Record<string, string>> = {
  posts: { created: "Created", edited: "Edited", published: "Published", rejected: "Rejected", removed: "Revoked", draft: "Back to review" },
  takedowns: { done: "Done", dismissed: "Dismissed", open: "Reopened" },
  settings: { settings: "Settings", channel: "Channel", bot: "Bot account", news_source: "News site" },
};

/** Names of the settings, for the activity log. */
export const SETTING_LABEL: Record<string, string> = {
  automationEnabled: "AI Automation on/off",
  crawlEnabled: "crawling new posts",
  hfModel: "Hugging Face model",
  defaultCrawlIntervalMinutes: "default crawl interval",
  searchLogRetentionDays: "search keyword retention",
  telegramEnabled: "Telegram notifications on/off",
  telegramChatId: "Telegram chat ID",
  telegramBotToken: "Telegram bot token",
  siteUrl: "site address",
};
