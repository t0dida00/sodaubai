import type { ListFilters } from "@/features/admin/lib/list-params";
import type {
  ActivityCategory,
  ActivityLog,
  AdminPost,
  AdminPostList,
  AdminSession,
  AdminState,
  AutomationOverview,
  BotAccount,
  BotCheck,
  BotImportResult,
  BotImportRow,
  BotInput,
  Channel,
  ChannelImportResult,
  ChannelImportRow,
  ChannelInput,
  CrawlLog,
  CrawlOutcome,
  Dashboard,
  Editor,
  LinkInput,
  NewPostInput,
  NewsSource,
  Topic,
  NewsSourceImportResult,
  NewsSourceImportRow,
  NewsSourceInput,
  PostRequestList,
  PostRequestStatus,
  PostUpdate,
  Removal,
  Settings,
  SettingsResponse,
  TakedownList,
  TakedownStatus,
} from "@/types/admin";
import { io } from "next/cache";
import { backendApiUrl, backendHeaders } from "./backend";

/*
 * Client for the backend's admin API (/api/v1/admin/*). Server-only: the session token lives in an httpOnly cookie
 * (server/admin-session.ts) and is sent as a Bearer token. Nothing here is cached: admin data is per editor and must
 * always be fresh.
 */

/** Shown when the backend cannot be reached at all. */
export const UNREACHABLE_MESSAGE = "Cannot reach the data server, please try again later";
/** Shown when BACKEND_URL is not set: the admin area only works against the backend. */
export const NO_BACKEND_MESSAGE = "The admin area is not connected to the data server (BACKEND_URL is missing)";

/**
 * The backend's few messages shared by the public and the admin API (internal/httpx: bad request, not found, rate
 * limit, internal error…) are Vietnamese, for the public site; the admin shows them in English. Every other admin API
 * message is already English.
 */
const SHARED_MESSAGES: Record<string, string> = {
  "Không có quyền truy cập": "Access denied",
  "Dữ liệu gửi lên không hợp lệ": "The data sent is not valid",
  "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút": "Too many requests, please try again in a few minutes",
  "Không tìm thấy đường dẫn": "Address not found",
  "Phương thức không được hỗ trợ": "Method not supported",
  "Đã có lỗi xảy ra, vui lòng thử lại sau": "Something went wrong, please try again later",
};

/** Error from the admin API; `message` is the backend's (English) message, safe to show to the editor. */
export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export function adminEnabled() {
  return Boolean(process.env.BACKEND_URL);
}

async function request<T>(
  path: string,
  {
    method = "GET",
    token,
    body,
    visitor,
  }: { method?: string; token?: string; body?: unknown; /** the visitor's address (login throttling) */ visitor?: string } = {},
): Promise<T> {
  if (!adminEnabled()) throw new AdminApiError(503, NO_BACKEND_MESSAGE);

  // Admin data is per request. Pages read the session cookie first, and with Partial Prefetching cookies() can resolve
  // during a runtime prerender, where the request below reads the clock and fails the prerender. io() keeps everything
  // after it out of every prerender; in a real request, server action or route handler it resolves immediately.
  await io();

  const headers = backendHeaders(visitor, { accept: "application/json" });
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers["content-type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${backendApiUrl()}/admin${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (error) {
    console.error(`admin API ${method} ${path} failed`, error);
    throw new AdminApiError(503, UNREACHABLE_MESSAGE);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = typeof data?.error === "string" ? data.error : UNREACHABLE_MESSAGE;
    throw new AdminApiError(res.status, SHARED_MESSAGES[message] ?? message);
  }
  return data as T;
}

/**
 * GET a file the backend builds (a CSV export): its response as it is, to be passed on to the browser. Errors are
 * AdminApiErrors, as with request().
 */
async function download(path: string, token: string): Promise<Response> {
  if (!adminEnabled()) throw new AdminApiError(503, NO_BACKEND_MESSAGE);
  await io();
  const headers = backendHeaders(undefined, { authorization: `Bearer ${token}` });
  let res: Response;
  try {
    res = await fetch(`${backendApiUrl()}/admin${path}`, { headers, cache: "no-store" });
  } catch (error) {
    console.error(`admin API GET ${path} failed`, error);
    throw new AdminApiError(503, UNREACHABLE_MESSAGE);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const message = typeof data?.error === "string" ? data.error : UNREACHABLE_MESSAGE;
    throw new AdminApiError(res.status, SHARED_MESSAGES[message] ?? message);
  }
  return res;
}

const postPath = (id: string) => `/posts/${encodeURIComponent(id)}`;

/** Monitor: calendar days (YYYY-MM-DD, Vietnam time, both included) a log is limited to; an absent end is open. */
export interface LogDateRange {
  from?: string;
  to?: string;
}

export const adminApi = {
  /** `visitor` is the address of whoever logs in: failed attempts are throttled per address and email. */
  login: (email: string, password: string, visitor?: string) =>
    request<AdminSession>("/login", { method: "POST", body: { email, password }, visitor }),
  logout: (token: string) => request<void>("/logout", { method: "POST", token }),
  me: (token: string) => request<Editor>("/me", { token }),

  /** One page of a tab; `filters` narrows it ("all" / "" = not filtered) and the counts follow. */
  listPosts: (token: string, state: AdminState, page: number, filters?: ListFilters) => {
    const params = new URLSearchParams({ state, page: String(page) });
    if (filters && filters.relevance !== "all") params.set("relevance", filters.relevance);
    if (filters?.group) params.set("group", filters.group);
    if (filters && filters.origin !== "all") params.set("origin", filters.origin);
    if (filters?.title?.trim()) params.set("title", filters.title.trim());
    return request<AdminPostList>(`/posts?${params}`, { token });
  },
  getPost: (token: string, id: string) => request<AdminPost>(postPath(id), { token }),
  updatePost: (token: string, id: string, update: PostUpdate) =>
    request<AdminPost>(postPath(id), { method: "PUT", token, body: update }),
  /** `removal` is required to take a post down (state "removed"). */
  setState: (token: string, id: string, state: AdminState, removal?: Removal) =>
    request<AdminPost>(`${postPath(id)}/state`, { method: "POST", token, body: { state, ...removal } }),
  setLinks: (token: string, id: string, links: LinkInput[]) =>
    request<AdminPost>(`${postPath(id)}/links`, { method: "PUT", token, body: links }),
  createPost: (token: string, input: NewPostInput) =>
    request<AdminPost>("/posts", { method: "POST", token, body: input }),

  dashboard: (token: string) => request<Dashboard>("/dashboard", { token }),

  listChannels: (token: string) => request<Channel[]>("/channels", { token }),
  createChannel: (token: string, input: ChannelInput) =>
    request<{ id: string }>("/channels", { method: "POST", token, body: input }),
  updateChannel: (token: string, id: string, input: ChannelInput) =>
    request<{ id: string }>(`/channels/${encodeURIComponent(id)}`, { method: "PUT", token, body: input }),
  /** Adds channels in bulk, all or nothing (see ChannelImportResult). */
  importChannels: (token: string, rows: ChannelImportRow[]) =>
    request<ChannelImportResult>("/channels/import", { method: "POST", token, body: { rows } }),
  /** Queues a crawl of the channel; the backend answers at once and crawls in the background (see Channel.crawlState). */
  crawlChannel: (token: string, id: string) =>
    request<{ queued: boolean }>(`/channels/${encodeURIComponent(id)}/crawl`, { method: "POST", token }),
  /**
   * Stops every crawl: the queue is emptied and the crawls under way have their browsers stopped, so a pass stuck on
   * a channel frees the whole list within seconds instead of running each one to the backend's five-minute limit.
   * `cancelled` is how many channels were stopped.
   */
  cancelCrawls: (token: string) => request<{ cancelled: number }>("/channels/crawl/cancel", { method: "POST", token }),
  /** Queues every tracked channel with an active bot; `queued` is how many. They are crawled one after another. */
  crawlAllChannels: (token: string) => request<{ queued: number }>("/channels/crawl", { method: "POST", token }),

  /** The topics editors have added, beside the ones in CATEGORY_LIST. */
  listTopics: (token: string) => request<Topic[]>("/topics", { token }),
  /** Adds a topic, or gives back the one already holding that name. */
  createTopic: (token: string, label: string) =>
    request<Topic>("/topics", { method: "POST", token, body: { label } }),
  listNewsSources: (token: string) => request<NewsSource[]>("/news-sources", { token }),
  createNewsSource: (token: string, input: NewsSourceInput) =>
    request<{ id: number }>("/news-sources", { method: "POST", token, body: input }),
  updateNewsSource: (token: string, id: number, input: NewsSourceInput) =>
    request<{ id: number }>(`/news-sources/${id}`, { method: "PUT", token, body: input }),
  /** Adds news sites in bulk, all or nothing (see NewsSourceImportResult). */
  importNewsSources: (token: string, rows: NewsSourceImportRow[]) =>
    request<NewsSourceImportResult>("/news-sources/import", { method: "POST", token, body: { rows } }),

  listBots: (token: string) => request<BotAccount[]>("/bots", { token }),
  createBot: (token: string, input: BotInput) => request<BotAccount>("/bots", { method: "POST", token, body: input }),
  updateBot: (token: string, id: number, input: BotInput) =>
    request<BotAccount>(`/bots/${id}`, { method: "PUT", token, body: input }),
  /** Opens a login window on the backend's machine and waits (minutes) until a person has logged the account in. */
  loginBot: (token: string, id: number) => request<void>(`/bots/${id}/login`, { method: "POST", token }),
  /**
   * Opens the platform with the account's stored session and reports whether it is still logged in ("Check login").
   * Nothing is crawled. An account the platform refuses is stopped, as a crawl finding it would stop it.
   */
  checkBot: (token: string, id: number) => request<BotCheck>(`/bots/${id}/check`, { method: "POST", token }),
  /**
   * Asks for a post request's link to be read ("Check"). It answers at once: a worker reads the link in the
   * background (a read drives a browser for about half a minute) and the list shows how it is going, the way it
   * shows a crawl.
   */
  checkPostRequest: (token: string, id: number, botId: number) =>
    request<{ queued: boolean }>(`/post-requests/${id}/check`, { method: "POST", token, body: { botId } }),

  /**
   * Asks for every open request that has not been read yet ("Check all"). The worker reads them one after
   * another, so the presses queue up instead of fighting over the browser. Answers how many were queued.
   */
  checkPostRequests: (token: string, botId: number) =>
    request<{ queued: number }>("/post-requests/check", { method: "POST", token, body: { botId } }),

  /** Adds accounts in bulk, all or nothing (see BotImportResult); they start paused. */
  importBots: (token: string, rows: BotImportRow[]) =>
    request<BotImportResult>("/bots/import", { method: "POST", token, body: { rows } }),
  /** The accounts as a CSV file, built by the backend. */
  exportBots: (token: string) => download("/bots/export", token),

  automation: (token: string) => request<AutomationOverview>("/automation", { token }),

  /** Monitor: one page of crawls (newest first), optionally of one status / channel, with every channel's last crawl. */
  crawlLog: (
    token: string,
    {
      status,
      group,
      page,
      pageSize,
      from,
      to,
    }: { status?: CrawlOutcome; group?: string; page: number; pageSize?: number } & LogDateRange,
  ) => {
    const params = new URLSearchParams({ page: String(page) });
    if (status) params.set("status", status);
    if (group) params.set("group", group);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (pageSize) params.set("pageSize", String(pageSize));
    return request<CrawlLog>(`/monitor/crawls?${params}`, { token });
  },
  /** Monitor: one page of editors' and the system's actions in a group, newest first. */
  activityLog: (
    token: string,
    category: ActivityCategory,
    page: number,
    pageSize?: number,
    range: LogDateRange & { status?: string } = {},
  ) => {
    const params = new URLSearchParams({ category, page: String(page) });
    if (pageSize) params.set("pageSize", String(pageSize));
    if (range.status) params.set("status", range.status);
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    return request<ActivityLog>(`/monitor/activity?${params}`, { token });
  },
  /**
   * Monitor: a whole log under its filters as a CSV file built by the backend (no pages; the newest 10,000 entries
   * at most). `params` are the log's filters: status, from, to, and category for the activity log.
   */
  exportLog: (token: string, log: "crawls" | "activity", params: URLSearchParams) =>
    download(`/monitor/${log}/export?${params}`, token),

  setTelegramToken: (token: string, botToken: string) =>
    request<SettingsResponse>("/settings/telegram-token", { method: "PUT", token, body: { token: botToken } }),
  testTelegram: (token: string) => request<void>("/settings/telegram-test", { method: "POST", token }),

  listPostRequests: (token: string, status: PostRequestStatus, page: number) =>
    request<PostRequestList>(`/post-requests?status=${status}&page=${page}`, { token }),
  decidePostRequests: (token: string, ids: number[], status: PostRequestStatus) =>
    request<{ changed: number }>("/post-requests/status", { method: "POST", token, body: { ids, status } }),

  listTakedowns: (token: string, status: TakedownStatus | "all") =>
    request<TakedownList>(`/takedown-requests?status=${status}`, { token }),
  setTakedownStatus: (token: string, id: number, status: TakedownStatus, note: string) =>
    request<void>(`/takedown-requests/${id}`, { method: "POST", token, body: { status, note } }),

  getSettings: (token: string) => request<SettingsResponse>("/settings", { token }),
  updateSettings: (token: string, settings: Settings) =>
    request<SettingsResponse>("/settings", { method: "PUT", token, body: settings }),
};
