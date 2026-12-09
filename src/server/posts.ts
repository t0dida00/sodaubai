import * as backend from "./backend";
import * as mock from "./mock/query";
import { PAGE_SIZE } from "@/lib/search-params";
import type { MetaResponse, Post, PostDetail, PostsQuery, PostsResponse } from "@/types/post";

/*
 * Server-side data access used by route handlers and Server Components. Three sources, one contract (types/post.ts):
 * - the Go backend when BACKEND_URL is set (the real data);
 * - the mock data only when USE_MOCK_DATA=1 (tests, and the backend's golden export; never a running site);
 * - otherwise nothing: an empty site, so no sample post can ever show up as if it were real.
 */

type Source = "backend" | "mock" | "empty";

function source(): Source {
  if (process.env.BACKEND_URL) return "backend";
  return process.env.USE_MOCK_DATA === "1" ? "mock" : "empty";
}

const backendEnabled = () => source() === "backend";

/** Posts matching the filters, sorted and paginated; `visitor` is their address (backend rate limits). */
export async function listPosts(query: PostsQuery, visitor?: string): Promise<PostsResponse> {
  switch (source()) {
    case "backend":
      return backend.listPosts(query, visitor);
    case "mock":
      return mock.listPosts(query);
    default:
      return { items: [], total: 0, matched: 0, page: 1, pageSize: PAGE_SIZE };
  }
}

/** Details of one published post; `null` if not found. */
export async function getPost(id: string): Promise<PostDetail | null> {
  const from = source();
  return from === "backend" ? backend.getPost(id) : from === "mock" ? mock.getPost(id) : null;
}

/** `lastUpdated` is "" on an empty site: nothing was ever crawled. */
export async function getMeta(): Promise<MetaResponse> {
  const from = source();
  if (from === "backend") return backend.getMeta();
  if (from === "mock") return mock.getMeta();
  return { lastUpdated: "", groupsFollowed: 0, groups: [], topics: [], keywords: [] };
}

/** Ids of every published post — for prerendering /posts/[id] and the sitemap. */
export async function listPostIds(): Promise<string[]> {
  const from = source();
  return from === "backend" ? backend.listPostIds() : from === "mock" ? mock.listPostIds() : [];
}

/** Related posts shown under a post (see mock/query.ts getRelatedPosts for the rules). */
export async function getRelatedPosts(id: string): Promise<Post[]> {
  const from = source();
  return from === "backend" ? backend.getRelatedPosts(id) : from === "mock" ? mock.getRelatedPosts(id) : [];
}

/**
 * Logs a search keyword for the admin's "hot searches" (anonymous, kept 90 days by default). Only the backend keeps
 * the log; with the mock it is a no-op.
 */
export async function recordSearch(q: string, visitor?: string): Promise<void> {
  if (backendEnabled()) await backend.recordSearch(q, visitor);
}

/** Counts a click on a suggested keyword; nothing to count on the mock. */
/** Counts a view of a post's page (anonymous: post and day). Only the backend counts; with the mock it is a no-op. */
export async function recordView(id: string, visitor?: string): Promise<void> {
  if (backendEnabled()) await backend.recordView(id, visitor);
}

export async function recordKeywordClick(keyword: string, visitor?: string): Promise<void> {
  if (backendEnabled()) await backend.recordKeywordClick(keyword, visitor);
}
