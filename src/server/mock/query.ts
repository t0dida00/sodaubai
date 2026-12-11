import { DETAILS } from "@/server/mock/details";
import { GROUPS } from "@/server/mock/groups";
import { VERIFIED_LINKS } from "@/server/mock/verified-links";
import { LAST_UPDATED, POSTS } from "@/server/mock/posts";
import { CATEGORY_LIST } from "@/lib/categories";
import { HOME_KEYWORDS } from "@/lib/constants";
import { PAGE_SIZE } from "@/lib/search-params";
import { findTerm, parseTerms, phraseOf, prepare } from "@/lib/text";
import type { Category, MetaResponse, Post, PostDetail, PostsQuery, PostsResponse, TimeRange, TopicCount } from "@/types/post";

/*
 * Queries over the mock data, with the same rules as the Go backend (whose contract tests compare against these
 * results). Synchronous on purpose: tests also use these functions to get fixtures. App code goes through
 * `server/posts.ts`, which picks this source or the backend.
 */

const DAY = 24 * 60 * 60 * 1000;

function inRange(post: Post, range: TimeRange, now: Date) {
  // By when the post went up here, as the sort is: "7 ngày qua" must not hide a post published
  // today because the original is older (decided 2026-12-11).
  const t = new Date(post.publishedAt).getTime();
  switch (range) {
    case "today": {
      // "Hôm nay" (today) in Vietnam time (UTC+7)
      const day = (d: number) => Math.floor((d + 7 * 3600 * 1000) / DAY);
      return day(t) === day(now.getTime());
    }
    case "7d":
      return now.getTime() - t <= 7 * DAY;
    case "30d":
      return now.getTime() - t <= 30 * DAY;
    default:
      return true;
  }
}

/** Searchable string of a post; fields are separated by " | " so phrases don't span two fields. */
function searchText(post: Post) {
  return prepare(
    [post.summary, post.location, post.subject?.name, post.subject?.kind, ...post.tags, post.source.group]
      .filter(Boolean)
      .join(" | "),
  );
}

/** Posts matching the filters, sorted and paginated. */
export function listPosts(query: PostsQuery): PostsResponse {
  const { q, category, range, sort } = query;

  // Mock data: use the last update as "now" so results are stable.
  const now = new Date(LAST_UPDATED);

  // Every keyword must appear; words typed with diacritics must match them exactly (see parseTerms)
  const terms = parseTerms(q);
  const phrase = terms.length > 1 ? phraseOf(terms) : null;
  const texts = new Map<string, ReturnType<typeof prepare>>();
  const textOf = (p: Post) => texts.get(p.id) ?? texts.set(p.id, searchText(p)).get(p.id)!;

  const filtered = POSTS.filter(
    (p) =>
      (category === "all" || p.categories.includes(category as Exclude<Category, "all">)) &&
      inRange(p, range, now) &&
      terms.every((t) => findTerm(textOf(p), t).length > 0),
  );

  const total = POSTS.filter((p) => inRange(p, range, now)).length;

  filtered.sort((a, b) => {
    const ta = new Date(a.publishedAt).getTime();
    const tb = new Date(b.publishedAt).getTime();
    if (sort === "oldest") return ta - tb;
    return tb - ta;
  });

  // Multi-word keywords: posts containing the exact contiguous phrase come first; within each group, time order is kept (stable sort)
  if (phrase) {
    const exact = new Set(filtered.filter((p) => findTerm(textOf(p), phrase).length > 0).map((p) => p.id));
    filtered.sort((a, b) => Number(exact.has(b.id)) - Number(exact.has(a.id)));
  }

  // Paginate; an out-of-range page returns the last page
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  const items = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(withGroupLogo);

  return { items, total, matched: filtered.length, page, pageSize: PAGE_SIZE };
}

const LOGO_BY_GROUP = new Map(GROUPS.map((g) => [g.name, g.logo]));

/** Attach the source group's logo so the list shows avatars like the group strip on the home page. */
function withGroupLogo(post: Post): Post {
  return { ...post, source: { ...post.source, logo: LOGO_BY_GROUP.get(post.source.group) ?? null } };
}

/** Details of one post; `null` if not found. */
export function getPost(id: string): PostDetail | null {
  const post = POSTS.find((p) => p.id === id);
  const detail = DETAILS[id];
  return post && detail ? { ...post, ...detail, author: detail.author ?? "", verifiedLinks: VERIFIED_LINKS[id] ?? [] } : null;
}

export function getMeta(): MetaResponse {
  const groups = GROUPS.map((g) => ({ ...g, postCount: POSTS.filter((p) => p.source.group === g.name).length }));
  return { lastUpdated: LAST_UPDATED, groupsFollowed: groups.length, groups, topics: topicCounts(POSTS), keywords: keywords(POSTS) };
}

/** Topics that have posts, in the order of the topic list. */
function topicCounts(posts: Post[]): TopicCount[] {
  return CATEGORY_LIST.map((c) => ({
    value: c.value,
    count: posts.filter((p) => p.categories.includes(c.value)).length,
  })).filter((t) => t.count > 0);
}

/** The keyword a post gives the home page's "Đang hot": the first of its subject's kinds ("Shop, Spa" → "Shop"). */
export function hotKeyword(post: Post): string {
  return (post.subject?.kind ?? "").split(",")[0].trim();
}

/**
 * Keywords suggested on the home page ("Đang hot"): the first kind of each post's subject (hotKeyword). Ranked by the
 * number of posts, then by the newest post, then by text (byte order).
 */
function keywords(posts: Post[]): string[] {
  const found = new Map<string, { text: string; posts: number; latest: number }>();
  for (const p of posts) {
    const text = hotKeyword(p);
    if (!text) continue;
    const k = found.get(text) ?? { text, posts: 0, latest: 0 };
    found.set(text, { text, posts: k.posts + 1, latest: Math.max(k.latest, new Date(p.postedAt).getTime()) });
  }
  return [...found.values()]
    .sort((a, b) => b.posts - a.posts || b.latest - a.latest || (a.text < b.text ? -1 : 1))
    .slice(0, HOME_KEYWORDS)
    .map((k) => k.text);
}

/** All ids with complete detail data — for prerendering /posts/[id] and the sitemap. */
export function listPostIds(): string[] {
  return POSTS.filter((p) => DETAILS[p.id]).map((p) => p.id);
}

/** Number of related posts shown on the detail page. */
export const RELATED_LIMIT = 4;

/**
 * Related posts: prefer posts sharing the most chips (tags); with equal shared chips, newer posts first.
 * If not enough, fill with the newest remaining posts. Never includes the current post.
 */
export function getRelatedPosts(id: string, limit = RELATED_LIMIT): Post[] {
  const post = POSTS.find((p) => p.id === id);
  if (!post) return [];
  const tags = new Set(post.tags);
  const time = (p: Post) => new Date(p.publishedAt).getTime();
  const others = POSTS.filter((p) => p.id !== id && DETAILS[p.id]).sort((a, b) => time(b) - time(a));

  const shared = (p: Post) => p.tags.filter((t) => tags.has(t)).length;
  const sameChips = others
    .filter((p) => shared(p) > 0)
    .sort((a, b) => shared(b) - shared(a) || time(b) - time(a))
    .slice(0, limit);
  const latest = others.filter((p) => !sameChips.includes(p)).slice(0, limit - sameChips.length);
  return [...sameChips, ...latest].map(withGroupLogo);
}
