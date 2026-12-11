export type VerifyStatus = "verified" | "unverified" | "responded";
import type { CategoryValue } from "@/lib/categories";

/**
 * A topic's value. `CategoryValue` is the 25 built-in topics, and the bare `string` lets through the ones
 * editors added (decided 2026-12-10): the backend makes their slugs, so the set is not known at build time.
 * The union keeps the built-in values suggested by the editor while still accepting any of them.
 */
export type TopicValue = CategoryValue | (string & {});

export type Category = "all" | TopicValue;
export type TimeRange = "today" | "7d" | "30d" | "all";
export type SortOrder = "newest" | "oldest";

export interface Post {
  id: string;
  postedAt: string; // ISO 8601, when it was written on the platform
  /**
   * When an editor published it here (ISO 8601). The public list sorts and filters by this, not by postedAt: a post
   * published today belongs at the top even when the original is older (decided 2026-12-11).
   */
  publishedAt: string;
  subject: { name: string; kind: string } | null; // null = an incident, not tied to a shop/brand
  location: string;
  summary: string;
  tags: string[];
  categories: Exclude<Category, "all">[];
  status: VerifyStatus;
  /** Source group; `logo` is attached by the API from the list of followed groups (`null`/missing → UI draws initials). */
  source: { group: string; url: string; logo?: string | null };
}

export interface PostsQuery {
  q: string;
  category: Category;
  range: TimeRange;
  sort: SortOrder;
  /** Results page, starting at 1. */
  page: number;
}

export interface PostsResponse {
  /** Posts on the current page. */
  items: Post[];
  /** Number of posts in the time range (before applying category/keywords). */
  total: number;
  /** Number of posts matching all filters, across all pages. */
  matched: number;
  /** Actual page returned (clamped to [1, page count]). */
  page: number;
  pageSize: number;
}

export interface MediaItem {
  id: string;
  type: "image" | "video";
  /** The image or video at the source's own address, as crawled (nothing is blurred). Used first. */
  src: string;
  /** Our stored copy of the same file, used when `src` no longer works; absent while there is no copy. */
  fallbackSrc?: string;
  /** Video thumbnail. */
  poster?: string;
  /** Our stored copy of the thumbnail. */
  fallbackPoster?: string;
  width: number;
  height: number;
}

/** Reputable news article that verified the incident (attached by an editor). */
export interface VerifiedLink {
  title: string;
  /** News outlet name. */
  publisher: string;
  url: string;
  publishedAt: string; // ISO 8601
}

export interface PostDetail extends Post {
  /** The post's text exactly as crawled: not edited or redacted. */
  content: string;
  /** Name of the person or page that wrote the post, as shown on the original; "" when it is not known. */
  author: string;
  media: MediaItem[];
  aiSummary: { text: string };
  archive: {
    firstCrawledAt: string;
    lastUpdatedAt: string;
    externalId: string;
    originalExists: boolean;
  };
  /** News articles that verified the incident; empty if none yet. */
  verifiedLinks: VerifiedLink[];
}

/** A social media group the system follows. */
export interface TrackedGroup {
  id: string;
  name: string;
  /** The group's original page on the social network; "" when the channel has no link. */
  url: string;
  /** Avatar path; `null` → UI draws initials. */
  logo: string | null;
  /** Our own copy of the avatar, used when `logo`'s address stops working; absent until the copy exists. */
  fallbackLogo?: string;
  members: number;
  /** Number of posts stored from this group. */
  postCount: number;
}

/** A topic that has published posts, with how many. */
export interface TopicCount {
  value: Exclude<Category, "all">;
  count: number;
}

export interface MetaResponse {
  lastUpdated: string;
  groupsFollowed: number;
  groups: TrackedGroup[];
  /** The topics that have at least one published post, in the order of `lib/categories.ts`. Empty without posts. */
  topics: TopicCount[];
  /**
   * Suggested keywords for the home page, taken from the published posts: the subjects and places that the most
   * posts are about (at most `HOME_KEYWORDS`). Empty without posts.
   */
  keywords: string[];
}
