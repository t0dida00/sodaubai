import { cacheLife, cacheTag } from "next/cache";
import type { MetaResponse, Post, PostDetail, PostsQuery, PostsResponse } from "@/types/post";

/*
 * Client for the Go backend (../dramadar-backend), used when BACKEND_URL is set. Server-only: BACKEND_URL is not
 * exposed to the browser, which keeps calling this app's own /api routes.
 *
 * Search results are fetched fresh on every request; post details, related posts, ids and meta are cached for a
 * few minutes ("use cache" + cacheLife), so post pages can be prerendered and refreshed in the background. Every cached
 * entry carries the PUBLIC_POSTS_TAG tag, which the admin actions expire when a change affects public posts.
 */

/** Cache tag of every cached public read; expired by the admin actions (features/admin/actions.ts). */
export const PUBLIC_POSTS_TAG = "public-posts";

const API_PREFIX = "/api/v1";

/** Error from the backend; the route handlers turn it into a JSON error for the UI. */
export class BackendError extends Error {
  constructor(
    readonly path: string,
    readonly status: number,
  ) {
    super(`Backend ${path} responded ${status}`);
  }
}

/** Base URL of the backend's versioned API, e.g. http://localhost:8080/api/v1. Throws if BACKEND_URL is not set. */
export function backendApiUrl() {
  const url = process.env.BACKEND_URL;
  if (!url) throw new Error("BACKEND_URL is not set");
  return url.replace(/\/+$/, "") + API_PREFIX;
}

/** A plain IP address (v4 or v6); anything else is not passed on. */
const IP = /^[0-9a-fA-F.:]{2,45}$/;

/**
 * The visitor's address, for the backend's per-visitor rate limits. Read from the header named by CLIENT_IP_HEADER
 * (e.g. `cf-connecting-ip` behind Cloudflare), else the last entry of X-Forwarded-For: the one added by the closest
 * proxy (the reverse proxy in front of this app must append the client's address, e.g. nginx
 * `$proxy_add_x_forwarded_for`; Next.js itself only fills the header when it is missing). Undefined when unknown.
 * Only used to name the visitor to the backend: never stored or logged.
 */
export function clientIp(headers: Headers): string | undefined {
  const name = process.env.CLIENT_IP_HEADER;
  const raw = name ? headers.get(name) : headers.get("x-forwarded-for")?.split(",").at(-1);
  const ip = raw?.trim();
  return ip && IP.test(ip) ? ip : undefined;
}

/**
 * Headers of every call to the backend: the secret shared with it (INTERNAL_TOKEN, required by the backend when it
 * has one) and, for a call made for a visitor, their address. A call without a visitor (cached reads, prerendering)
 * is the app's own and is not rate limited by the backend.
 */
export function backendHeaders(visitor?: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers = { ...extra };
  const token = process.env.INTERNAL_TOKEN;
  if (token) headers["x-internal-token"] = token;
  if (token && visitor) headers["x-client-ip"] = visitor;
  return headers;
}

/** GET a backend path; with `nullOn404`, a 404 returns null instead of throwing. */
async function get<T>(path: string, nullOn404 = false, visitor?: string): Promise<T | null> {
  const res = await fetch(backendApiUrl() + path, { headers: backendHeaders(visitor, { accept: "application/json" }) });
  if (nullOn404 && res.status === 404) return null;
  if (!res.ok) throw new BackendError(path, res.status);
  return (await res.json()) as T;
}

/** Search results, fetched for `visitor` (their address, see clientIp). */
export async function listPosts(query: PostsQuery, visitor?: string): Promise<PostsResponse> {
  // Send every filter explicitly so results don't depend on the backend's defaults.
  const params = new URLSearchParams({
    q: query.q,
    category: query.category,
    range: query.range,
    sort: query.sort,
    page: String(query.page),
  });
  return (await get<PostsResponse>(`/posts?${params}`, false, visitor))!;
}

export async function getPost(id: string): Promise<PostDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_POSTS_TAG);
  return get<PostDetail>(`/posts/${encodeURIComponent(id)}`, true);
}

export async function getRelatedPosts(id: string): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_POSTS_TAG);
  return (await get<Post[]>(`/posts/${encodeURIComponent(id)}/related`, true)) ?? [];
}

export async function listPostIds(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_POSTS_TAG);
  return (await get<string[]>("/posts/ids"))!;
}

export async function getMeta(): Promise<MetaResponse> {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_POSTS_TAG);
  return (await get<MetaResponse>("/meta"))!;
}

/** Records one anonymous search keyword (no IP, cookie or user id). */
export async function recordSearch(q: string, visitor?: string): Promise<void> {
  const res = await fetch(backendApiUrl() + "/search-log", {
    method: "POST",
    headers: backendHeaders(visitor, { "content-type": "application/json" }),
    body: JSON.stringify({ q }),
  });
  if (!res.ok) throw new BackendError("/search-log", res.status);
}

/** What a person typed in the takedown form (`POST /takedown-requests`). */
export interface TakedownInput {
  postId: string;
  name: string;
  contact: string;
  relation: string;
  reason: string;
}

/**
 * Sends a takedown request for `visitor` (their address, for the backend's rate limit; never stored). Answers the
 * backend's status and, when it refused, its Vietnamese message.
 */
export async function submitTakedown(input: TakedownInput, visitor?: string): Promise<{ status: number; error?: string }> {
  const res = await fetch(backendApiUrl() + "/takedown-requests", {
    method: "POST",
    headers: backendHeaders(visitor, { "content-type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (res.ok) return { status: res.status };
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  return { status: res.status, error: body?.error };
}

/** A post suggested from the public site ("Đề xuất vụ việc"): the link, and an optional note, name and email. */
export interface PostRequestInput {
  url: string;
  note: string;
  name: string;
  email: string;
  /** The form's hidden trap field: "" from a person; the backend drops a form that has it. */
  website: string;
}

/** Passes a post suggestion on to the backend; its status, and its message when it refused. */
export async function submitPostRequest(input: PostRequestInput, visitor?: string): Promise<{ status: number; error?: string }> {
  const res = await fetch(backendApiUrl() + "/post-requests", {
    method: "POST",
    headers: backendHeaders(visitor, { "content-type": "application/json" }),
    body: JSON.stringify(input),
  });
  if (res.ok) return { status: res.status };
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  return { status: res.status, error: body?.error };
}

/** Counts one click on a keyword suggested on the home page (keyword and day only). */
/** Counts one view of a published post's page for `visitor` (their address; the backend counts post and day only). */
export async function recordView(id: string, visitor?: string): Promise<void> {
  const path = `/posts/${encodeURIComponent(id)}/view`;
  const res = await fetch(backendApiUrl() + path, { method: "POST", headers: backendHeaders(visitor) });
  if (!res.ok) throw new BackendError(path, res.status);
}

export async function recordKeywordClick(keyword: string, visitor?: string): Promise<void> {
  const res = await fetch(backendApiUrl() + "/keyword-clicks", {
    method: "POST",
    headers: backendHeaders(visitor, { "content-type": "application/json" }),
    body: JSON.stringify({ keyword }),
  });
  if (!res.ok) throw new BackendError("/keyword-clicks", res.status);
}
