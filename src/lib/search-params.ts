import { CATEGORY_LIST } from "./categories";
import type { Category, PostsQuery, SortOrder, TimeRange } from "@/types/post";

/** Delay after the last keystroke before auto-searching (ms). */
export const SEARCH_DEBOUNCE_MS = 350;

/** Posts per results page. */
export const PAGE_SIZE = 10;

export const DEFAULT_QUERY: PostsQuery = {
  q: "",
  category: "all",
  range: "7d",
  sort: "newest",
  page: 1,
};

/** Valid page number (positive integer); invalid values fall back to page 1. */
export function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

const CATEGORY_VALUES = new Set<string>(["all", ...CATEGORY_LIST.map((c) => c.value)]);
const RANGES = new Set<string>(["today", "7d", "30d", "all"]);
const SORTS = new Set<string>(["newest", "oldest"]);

type ParamsLike = { get(name: string): string | null };

/** Read filters from the URL; invalid values use defaults. */
export function fromSearchParams(sp: ParamsLike): PostsQuery {
  const category = sp.get("category") ?? "";
  const range = sp.get("range") ?? "";
  const sort = sp.get("sort") ?? "";
  return {
    q: (sp.get("q") ?? "").trim(),
    category: CATEGORY_VALUES.has(category) ? (category as Category) : DEFAULT_QUERY.category,
    range: RANGES.has(range) ? (range as TimeRange) : DEFAULT_QUERY.range,
    sort: SORTS.has(sort) ? (sort as SortOrder) : DEFAULT_QUERY.sort,
    page: parsePage(sp.get("page")),
  };
}

/** Serialize filters to a compact URL string: omit default values. */
export function toSearchString(query: Partial<PostsQuery>): string {
  const full = { ...DEFAULT_QUERY, ...query };
  const sp = new URLSearchParams();
  if (full.q.trim()) sp.set("q", full.q.trim());
  (["category", "range", "sort"] as const).forEach((k) => {
    if (full[k] !== DEFAULT_QUERY[k]) sp.set(k, full[k]);
  });
  if (full.page > 1) sp.set("page", String(full.page));
  return sp.toString();
}

export function searchHref(query: Partial<PostsQuery>) {
  const s = toSearchString(query);
  return s ? `/search?${s}` : "/search";
}
