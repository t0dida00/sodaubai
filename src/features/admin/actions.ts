"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { AdminApiError, UNREACHABLE_MESSAGE, adminApi, type LogDateRange } from "@/server/admin-api";
import { HOME_PATH, LOGIN_PATH, clearSession, getSessionToken, requireToken, saveSession } from "@/server/admin-session";
import { PUBLIC_POSTS_TAG, clientIp } from "@/server/backend";
import { parseChannelCsv } from "./lib/channel-csv";
import { parseNewsSourceCsv } from "./lib/news-source-csv";
import { parseBotCsv } from "./lib/bot-csv";
import { LOG_PAGE_SIZE } from "@/lib/constants";
import type {
  ActivityCategory,
  AdminPost,
  AdminState,
  BotCheck,
  BotImportResult,
  BotInput,
  ChannelImportResult,
  ChannelInput,
  CrawlOutcome,
  CrawlStatus,
  ImportRowError,
  NewsSourceImportResult,
  NewsSourceInput,
  PostRequestStatus,
  Removal,
  Topic,
  TakedownStatus,
} from "@/types/admin";
import {
  parseBotForm,
  parseChannelForm,
  parseNewsSourceForm,
  parseNewPostForm,
  parsePostForm,
  parseSettingsForm,
  toLinkInputs,
  type LinkDraft,
} from "./lib/form";

/*
 * Server actions of the admin area. Every action checks the session itself (actions are reachable by direct POST);
 * the backend checks it again. Errors come back as `{ error }` with a message for the editor.
 */

export interface ActionState {
  error?: string;
  /** Set on success; changes on every success so forms can react to it. */
  doneAt?: number;
  /** Bulk actions: how many records were changed (also when some failed). */
  done?: number;
  /** Set on success by actions that end on another page: the client goes there (after its toast). */
  href?: string;
}

export async function login(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password" };

  try {
    await saveSession(await adminApi.login(email, password, clientIp(await headers())));
  } catch (error) {
    return failure(error);
  }
  redirect(HOME_PATH);
}

export async function logout() {
  const token = await getSessionToken();
  if (token) await adminApi.logout(token).catch(() => {}); // the cookie goes away either way
  await clearSession();
  redirect(LOGIN_PATH);
}

export async function savePost(id: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return mutate((token) => adminApi.updatePost(token, id, parsePostForm(fd)));
}

export async function saveLinks(id: string, rows: LinkDraft[]): Promise<ActionState> {
  return mutate((token) => adminApi.setLinks(token, id, toLinkInputs(rows)));
}

export async function changeState(id: string, from: AdminState, to: AdminState, removal?: Removal): Promise<ActionState> {
  // Leaving "published" also changes what the public sees
  return mutate((token) => adminApi.setState(token, id, to, removal), from === "published");
}

/** At most this many posts change in one bulk action (a page of the list has 20). */
const BULK_LIMIT = 100;

/**
 * Moves several posts of one tab to another state (bulk action). Every post is tried, each checked by the backend
 * like a single change: `done` says how many went through, and `error` (when some did not) how many failed and why
 * the first one did.
 */
export async function changeStates(ids: string[], from: AdminState, to: AdminState, removal?: Removal): Promise<ActionState> {
  const token = await requireToken();
  const wanted = [...new Set(ids)].slice(0, BULK_LIMIT);
  let done = 0;
  let firstError: string | undefined;
  for (const id of wanted) {
    try {
      await adminApi.setState(token, id, to, removal);
      done++;
    } catch (error) {
      firstError ??= failure(await signOutOn401(error)).error;
    }
  }
  if (done > 0) {
    // Publishing, or leaving "published", changes what the public sees
    if (from === "published" || to === "published") updateTag(PUBLIC_POSTS_TAG);
    else refresh();
  }
  const failed = wanted.length - done;
  if (failed > 0) return { done, error: `${failed} post${failed === 1 ? "" : "s"} could not be changed: ${firstError}` };
  return { done, doneAt: Date.now() };
}

/** Creates a manual draft; `href` is its review screen, which the form then opens. */
export async function createPost(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const token = await requireToken();
  let id: string;
  try {
    id = (await adminApi.createPost(token, parseNewPostForm(fd))).id;
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  refresh(); // the sidebar's draft count changes too
  return { doneAt: Date.now(), href: `/admin/posts/${encodeURIComponent(id)}` };
}

/** Adds a channel (`id` null) or replaces one. Channels are public (/meta), so the public caches are expired. */
export async function saveChannel(id: string | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return saveChannelInput(id, parseChannelForm(fd));
}

/** Pauses or resumes a channel, keeping its other fields. */
export async function setChannelActive(id: string, input: ChannelInput): Promise<ActionState> {
  return saveChannelInput(id, input);
}

/** The largest CSV file an import reads. */
const MAX_IMPORT_BYTES = 1024 * 1024;

/**
 * Adds the channels of a CSV file (form field "file"), all or nothing: `created` when they were added, otherwise
 * `errors` line by line (from reading the file or from the backend's checks), or `error` for the file as a whole.
 */
export async function importChannels(fd: FormData): Promise<ActionState & { created?: number; errors?: ImportRowError[] }> {
  const token = await requireToken();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file" };
  if (file.size > MAX_IMPORT_BYTES) return { error: "The file is larger than 1 MB" };
  const { rows, errors } = parseChannelCsv(await file.text());
  if (errors.length > 0) return { errors };
  if (rows.length === 0) return { error: "The file has no channels" };
  let result: ChannelImportResult;
  try {
    result = await adminApi.importChannels(token, rows);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  if (result.errors.length > 0) return { errors: result.errors };
  // Channels are listed on the public site (/meta)
  updateTag(PUBLIC_POSTS_TAG);
  return { created: result.created, doneAt: Date.now() };
}

async function saveChannelInput(id: string | null, input: ChannelInput) {
  return change(
    (token) => (id ? adminApi.updateChannel(token, id, input) : adminApi.createChannel(token, input)),
    true,
  );
}

/**
 * Adds a topic under the name an editor typed and returns it. A name already in use — whatever its case or
 * spacing, built in or added before — gives back the topic holding it, so the same words never become two topics.
 * The list of topics is shared by every post, so the public pages are expired.
 */
export async function addTopic(label: string): Promise<ActionState & { topic?: Topic }> {
  const token = await requireToken();
  let topic: Topic;
  try {
    topic = await adminApi.createTopic(token, label);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  updateTag(PUBLIC_POSTS_TAG);
  return { topic, doneAt: Date.now() };
}

/** Adds a news source (`id` null) or replaces one. News sources are not public. */
export async function saveNewsSource(id: number | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  return saveNewsSourceInput(id, parseNewsSourceForm(fd));
}

/** Pauses or resumes a news source, keeping its name and domain. */
export async function setNewsSourceActive(id: number, input: NewsSourceInput): Promise<ActionState> {
  return saveNewsSourceInput(id, input);
}

/**
 * Adds the news sites of a CSV file (form field "file"), all or nothing: `created` when they were added, otherwise
 * `errors` line by line, or `error` for the file as a whole. News sites are not public: only the page is refreshed.
 */
export async function importNewsSources(fd: FormData): Promise<ActionState & { created?: number; errors?: ImportRowError[] }> {
  const token = await requireToken();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file" };
  if (file.size > MAX_IMPORT_BYTES) return { error: "The file is larger than 1 MB" };
  const { rows, errors } = parseNewsSourceCsv(await file.text());
  if (errors.length > 0) return { errors };
  if (rows.length === 0) return { error: "The file has no news sites" };
  let result: NewsSourceImportResult;
  try {
    result = await adminApi.importNewsSources(token, rows);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  if (result.errors.length > 0) return { errors: result.errors };
  refresh();
  return { created: result.created, doneAt: Date.now() };
}

async function saveNewsSourceInput(id: number | null, input: NewsSourceInput) {
  return change((token) => (id ? adminApi.updateNewsSource(token, id, input) : adminApi.createNewsSource(token, input)));
}

/** Marks a takedown request handled, dismissed, or open again, with the editor's note. */
export async function setTakedownStatus(id: number, status: TakedownStatus, note: string): Promise<ActionState> {
  return change((token) => adminApi.setTakedownStatus(token, id, status, note));
}

/** Gives suggested posts a status (done, dismissed, or open again); `done` is how many were changed. */
export async function decidePostRequests(ids: number[], status: PostRequestStatus): Promise<ActionState & { done?: number }> {
  const token = await requireToken();
  try {
    const { changed } = await adminApi.decidePostRequests(token, ids, status);
    refresh();
    return { done: changed, doneAt: Date.now() };
  } catch (error) {
    return failure(await signOutOn401(error));
  }
}

/** Adds a crawler account (`id` null, starts paused) or replaces one. */
export async function saveBot(id: number | null, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const input = parseBotForm(fd);
  return change((token) => (id ? adminApi.updateBot(token, id, input) : adminApi.createBot(token, input)));
}

/** Activates or pauses a crawler account, keeping its label and secret name. */
export async function setBotStatus(id: number, input: BotInput): Promise<ActionState> {
  return change((token) => adminApi.updateBot(token, id, input));
}

/**
 * Asks for a channel to be crawled now ("Crawl now"). The backend only queues it and answers at once; the crawl runs
 * in the background and the channel list shows its progress (`crawlState`, then `lastCrawl`).
 */
export async function crawlChannel(id: string): Promise<ActionState> {
  return change((token) => adminApi.crawlChannel(token, id));
}

/**
 * Stops every crawl ("Cancel all"): the queue is emptied and the crawls under way are stopped, so a pass stuck on a
 * channel frees the whole list within seconds rather than at the backend's five-minute limit. Each stopped run is
 * recorded as cancelled, apart from a crawl that broke by itself. `cancelled` is how many channels were stopped.
 */
export async function cancelCrawls(): Promise<ActionState & { cancelled?: number }> {
  const token = await requireToken();
  let cancelled: number;
  try {
    ({ cancelled } = await adminApi.cancelCrawls(token));
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  refresh();
  return { cancelled, doneAt: Date.now() };
}

/** Queues every tracked channel with an active bot; `queued` is how many were. They are crawled one after another. */
export async function crawlAllChannels(): Promise<ActionState & { queued?: number }> {
  const token = await requireToken();
  let queued: number;
  try {
    ({ queued } = await adminApi.crawlAllChannels(token));
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  refresh();
  return { queued, doneAt: Date.now() };
}

/**
 * How the channels' crawls are going, for the shell's progress toasts (`CrawlWatcher`). It is polled in the
 * background, so it never redirects or refreshes: without a session or on an error there is simply nothing to show.
 */
export async function crawlStatus(): Promise<{ crawls?: CrawlStatus[] }> {
  const token = await getSessionToken();
  if (!token) return {};
  try {
    const channels = await adminApi.listChannels(token);
    return { crawls: channels.map(({ id, name, crawlState, lastCrawl }) => ({ id, name, crawlState, lastCrawl })) };
  } catch (error) {
    unstable_rethrow(error);
    return {};
  }
}

/**
 * Opens a browser window on the crawler's machine for a person to log the bot account in ("Log in"), and waits
 * until they are done (up to a few minutes). The password is typed there, never here.
 */
export async function loginBot(id: number): Promise<ActionState> {
  return change((token) => adminApi.loginBot(token, id));
}

/**
 * Checks whether a bot account's stored session is still good ("Check login"), without crawling anything: an
 * expired session or a checkpoint otherwise only shows up when the next crawl fails. An account the platform
 * refuses is stopped by the backend, so the list is refreshed either way.
 */
export async function checkBot(id: number): Promise<ActionState & { check?: BotCheck }> {
  const token = await requireToken();
  let check: BotCheck;
  try {
    check = await adminApi.checkBot(token, id);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  refresh();
  return { check, doneAt: Date.now() };
}

/**
 * Asks for every open request that has not been read yet ("Check all"), read with the crawler account the
 * editor chose. It returns at once with how many were queued; the worker reads them one after another and each
 * row follows its own read.
 */
export async function checkPostRequests(botId = 0): Promise<ActionState & { queued?: number }> {
  const token = await requireToken();
  try {
    const { queued } = await adminApi.checkPostRequests(token, botId);
    refresh();
    return { queued, doneAt: Date.now() };
  } catch (error) {
    return failure(await signOutOn401(error));
  }
}

/**
 * Asks for a post request's link to be read ("Check"), with the crawler account the editor chose for a Facebook link. It returns as soon as the read is recorded: a worker opens the
 * post in the background and the list shows how it is going, the way it shows a crawl. The draft it makes goes through
 * the classifier and the analysis agents like a crawled post, and deciding that draft settles the request.
 */
export async function checkPostRequest(id: number, botId = 0): Promise<ActionState> {
  const token = await requireToken();
  try {
    await adminApi.checkPostRequest(token, id, botId);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  refresh();
  return { doneAt: Date.now() };
}

/**
 * Adds the crawler accounts of a CSV file (form field "file"), all or nothing, paused: `created` when they were
 * added, otherwise `errors` line by line (from reading the file or from the backend's checks), or `error` for the
 * file as a whole.
 */
export async function importBots(fd: FormData): Promise<ActionState & { created?: number; errors?: ImportRowError[] }> {
  const token = await requireToken();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file" };
  if (file.size > MAX_IMPORT_BYTES) return { error: "The file is larger than 1 MB" };
  const { rows, errors } = parseBotCsv(await file.text());
  if (errors.length > 0) return { errors };
  if (rows.length === 0) return { error: "The file has no accounts" };
  let result: BotImportResult;
  try {
    result = await adminApi.importBots(token, rows);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  if (result.errors.length > 0) return { errors: result.errors };
  refresh();
  return { created: result.created, doneAt: Date.now() };
}

export async function saveSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  return change((token) => adminApi.updateSettings(token, parseSettingsForm(fd)));
}

/** Saves the Telegram bot token ("" removes it). The token goes to the backend and is never sent back. */
export async function saveTelegramToken(botToken: string): Promise<ActionState> {
  return change((token) => adminApi.setTelegramToken(token, botToken.trim()));
}

/** Sends a test message to the Telegram chat set up in the settings. */
export async function testTelegram(): Promise<ActionState> {
  const token = await requireToken();
  try {
    await adminApi.testTelegram(token);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  return { doneAt: Date.now() };
}

/** Monitor: one step of the crawl log (pages of LOG_PAGE_SIZE, newest first), with its filters. */
export async function loadCrawlLog(filters: { status?: CrawlOutcome; group?: string } & LogDateRange, page: number) {
  const token = await requireToken();
  try {
    const log = await adminApi.crawlLog(token, { ...filters, page, pageSize: LOG_PAGE_SIZE });
    return { items: log.items, total: log.total, page: log.page };
  } catch (error) {
    return failure(await signOutOn401(error));
  }
}

/** Monitor: one step of an activity log, of one status (`kind`, empty for all) within a date range. */
export async function loadActivityLog(category: ActivityCategory, page: number, range: LogDateRange & { status?: string } = {}) {
  const token = await requireToken();
  try {
    const log = await adminApi.activityLog(token, category, page, LOG_PAGE_SIZE, range);
    return { items: log.items, total: log.total, page: log.page };
  } catch (error) {
    return failure(await signOutOn401(error));
  }
}

/** Runs an admin API change that is not about one post, then refreshes the page (and the public caches if asked). */
async function change(run: (token: string) => Promise<unknown>, affectsPublic = false): Promise<ActionState> {
  const token = await requireToken();
  try {
    await run(token);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  if (affectsPublic) updateTag(PUBLIC_POSTS_TAG);
  else refresh();
  return { doneAt: Date.now() };
}

/**
 * Runs an admin API change, then refreshes the page. If the post is (or just was) public, the public caches are
 * expired too, so the public post page, search and sitemap show the change right away.
 */
async function mutate(run: (token: string) => Promise<AdminPost>, wasPublic = false): Promise<ActionState> {
  const token = await requireToken();
  let post: AdminPost;
  try {
    post = await run(token);
  } catch (error) {
    return failure(await signOutOn401(error));
  }
  if (wasPublic || post.state === "published") updateTag(PUBLIC_POSTS_TAG);
  else refresh();
  return { doneAt: Date.now() };
}

/** An expired session ends on the login page; any other error is passed on. */
async function signOutOn401(error: unknown) {
  if (error instanceof AdminApiError && error.status === 401) {
    await clearSession();
    redirect(LOGIN_PATH);
  }
  return error;
}

function failure(error: unknown): ActionState {
  unstable_rethrow(error);
  if (error instanceof AdminApiError) return { error: error.message };
  console.error("admin action failed", error);
  return { error: UNREACHABLE_MESSAGE };
}
