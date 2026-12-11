import type {
  AdminPost,
  AdminPostList,
  AutomationOverview,
  BotAccount,
  Channel,
  Dashboard,
  NewsSource,
  SettingsResponse,
} from "@/types/admin";

/** A draft as the admin API returns it (shape of ../dramadar-backend testdata/mock/drafts.json, d1). */
export function draftPost(overrides: Partial<AdminPost> = {}): AdminPost {
  return {
    id: "d1",
    state: "draft",
    origin: "ai",
    postedAt: "2026-12-06T20:10:00+07:00",
    createdAt: "2026-12-06T21:00:00+07:00",
    updatedAt: "2026-12-06T21:00:00+07:00",
    publishedAt: null,
    reviewedAt: null,
    reviewedBy: null,
    subject: { name: "Spa mẫu K", kind: "Spa" },
    location: "Quận 3, TP.HCM",
    summary: "Khách tố spa mẫu K làm bỏng da sau liệu trình",
    content: "Mình đi làm liệu trình ở spa mẫu K, nhân viên Nguyễn Văn A tư vấn...",
    tags: ["spa", "bỏng da"],
    categories: ["my-pham"],
    status: "unverified",
    source: { group: "Review Sài Gòn", url: "https://facebook.com/groups/x/posts/1", logo: null },
    aiSummary: { text: "Khách cáo buộc spa gây bỏng da." },
    archive: {
      firstCrawledAt: "2026-12-06T20:30:00+07:00",
      lastUpdatedAt: "2026-12-06T21:00:00+07:00",
      externalId: "fb-123",
      originalExists: true,
    },
    media: [
      { id: "img1", type: "image", src: "/mock/a.jpg", width: 800, height: 600 },
      { id: "img2", type: "image", src: "/mock/b.jpg", width: 800, height: 600 },
    ],
    verifiedLinks: [],
    participants: [],
    author: "",
    allowedStates: ["published", "rejected"],
    history: [],
    ...overrides,
  };
}

export function postList(overrides: Partial<AdminPostList> = {}): AdminPostList {
  const { id, state, postedAt, updatedAt, subject, location, summary, tags, categories, status } =
    draftPost();
  return {
    items: [
      {
        id,
        state,
        postedAt,
        updatedAt,
        subject,
        location,
        summary,
        tags,
        categories,
        status,
        group: "Review Sài Gòn",
        url: "https://www.facebook.com/groups/reviewsaigon/posts/1001/",
        relevance: "unknown",
        participants: [],
        author: "",
        duplicates: 0,
        origin: "ai",
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
    counts: { draft: 4, published: 38, rejected: 1, removed: 0 },
    ...overrides,
  };
}

export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return {
    periodDays: 7,
    expiringDrafts: { relevant: 0, irrelevant: 0, unknown: 0 },
    posts: { draft: 4, published: 38, rejected: 1, removed: 0, total: 43 },
    publishedInPeriod: 28,
    channels: { active: 5, total: 6 },
    bots: { active: 1, paused: 1, checkpoint: 1 },
    workers: { online: 0, total: 2 },
    automationEnabled: true,
    reviewQueue: postList().items,
    hotTopics: [
      { value: "lua-dao", count: 9 },
      { value: "am-thuc", count: 4 },
    ],
    hotTags: [{ value: "spa", count: 3 }],
    hotKeywords: [
      { keyword: "Spa mẫu K", views: 41 },
      { keyword: "Quận 3, TP.HCM", views: 27 },
    ],
    trend: [
      { date: "2026-12-04", newPosts: 2, published: 2, searches: 0, views: 0 },
      { date: "2026-12-05", newPosts: 3, published: 2, searches: 24, views: 50 },
      { date: "2026-12-06", newPosts: 24, published: 20, searches: 99, views: 130 },
    ],
    ...overrides,
  };
}

export function channel(overrides: Partial<Channel> = {}): Channel {
  return {
    id: "review-sai-gon",
    platform: "facebook",
    externalId: null,
    name: "Review Sài Gòn",
    url: "https://facebook.com/groups/reviewsaigon",
    logo: null,
    members: 12400,
    active: true,
    crawlIntervalMinutes: 60,
    lastCrawledAt: "2026-12-06T21:40:00+07:00",
    createdAt: "2026-11-01T09:00:00+07:00",
    posts: { draft: 2, published: 10, total: 12 },
    bot: { id: 1, label: "Bot Sài Gòn 1", status: "active" },
    crawlState: null,
    lastCrawl: null,
    ...overrides,
  };
}

export function newsSource(overrides: Partial<NewsSource> = {}): NewsSource {
  return {
    id: 1,
    name: "Báo mẫu Tin nhanh",
    domain: "example.com",
    active: true,
    createdAt: "2026-11-01T09:00:00+07:00",
    links: 4,
    ...overrides,
  };
}

export function bot(overrides: Partial<BotAccount> = {}): BotAccount {
  return {
    id: 1,
    label: "Bot Sài Gòn 1",
    account: "sodaubai.saigon.1",
    platform: "facebook",
    secretRef: "crawler/fb-saigon-1",
    status: "active",
    statusMessage: null,
    statusChangedAt: "2026-12-06T08:00:00+07:00",
    lastUsedAt: "2026-12-06T21:40:00+07:00",
    createdAt: "2026-11-01T09:00:00+07:00",
    updatedAt: "2026-12-06T08:00:00+07:00",
    ...overrides,
  };
}

export function automation(overrides: Partial<AutomationOverview> = {}): AutomationOverview {
  const none = { succeeded: 0, failed: 0, running: 0, skipped: 0, items: 0 };
  return {
    enabled: true,
    crawlEnabled: true,
    model: "",
    workers: [
      {
        id: "crawler-1",
        kind: "crawler",
        version: "0.1.0",
        startedAt: "2026-12-06T08:00:00+07:00",
        lastSeenAt: "2026-12-06T20:25:00+07:00",
        online: false,
      },
    ],
    last24h: { crawl: { succeeded: 2, failed: 1, running: 0, skipped: 0, items: 23 }, analyze: none, media: none },
    runs: [
      {
        id: 9,
        kind: "crawl",
        status: "failed",
        group: "Hóng biến Hà Nội",
        postId: null,
        bot: "Bot Hà Nội",
        items: 0,
        message: "Facebook yêu cầu xác minh tài khoản",
        startedAt: "2026-12-06T21:00:00+07:00",
        finishedAt: "2026-12-06T21:01:00+07:00",
      },
    ],
    ...overrides,
  };
}

export function settings(overrides: Partial<SettingsResponse> = {}): SettingsResponse {
  return {
    automationEnabled: true,
    crawlEnabled: true,
    hfModel: "",
    defaultCrawlIntervalMinutes: 60,
    searchLogRetentionDays: 90,
    checkPlatforms: ["facebook", "threads"],
    telegramEnabled: true,
    telegramChatId: "",
    siteUrl: "",
    updatedAt: null,
    telegramTokenSet: false,
    ...overrides,
  };
}
