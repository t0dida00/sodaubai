import type { MetaResponse, PostDetail, PostsQuery, PostsResponse } from "@/types/post";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.error ?? `Không tải được dữ liệu (${res.status})`, res.status);
  }
  return res.json();
}

export function fetchPosts(query: PostsQuery, signal?: AbortSignal) {
  const params = new URLSearchParams({
    q: query.q,
    category: query.category,
    range: query.range,
    sort: query.sort,
  });
  if (query.page > 1) params.set("page", String(query.page));
  return request<PostsResponse>(`/api/posts?${params}`, signal);
}

export function fetchPost(id: string, signal?: AbortSignal) {
  return request<PostDetail>(`/api/posts/${encodeURIComponent(id)}`, signal);
}

export function fetchMeta(signal?: AbortSignal) {
  return request<MetaResponse>("/api/meta", signal);
}

/** Logs a search keyword for the "hot searches" stats (anonymous: keyword only). Best effort, never throws. */
export function logSearch(q: string) {
  fetch("/api/search-log", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ q }),
    keepalive: true,
  }).catch(() => {});
}
