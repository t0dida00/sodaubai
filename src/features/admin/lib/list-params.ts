import { ADMIN_STATES, POST_ORIGIN_LABEL, RELEVANCE_LABEL } from "@/lib/constants";
import type { AdminState, PostOrigin, Relevance } from "@/types/admin";

/** Filters of the admin posts list. "all" (or "" for the channel) does not filter. */
export interface ListFilters {
  /** The classifier's label ("Relevance"). */
  relevance: Relevance | "all";
  /** Channel id ("Channel"); "" for every channel. */
  group: string;
  /** How the post got in ("Source type"). */
  origin: PostOrigin | "all";
  /** Words to find in the title (with or without diacritics); "" or absent for no search. */
  title?: string;
}

/**
 * The label shown when the URL names none. The review queue opens on the Relevant posts (decided 2026-12-10): it is
 * the queue an editor works through, and the posts worth reading first are the ones the classifier marked relevant.
 * The other tabs list what already happened, so they show everything. A tab's own choice is still one click away.
 */
const DEFAULT_RELEVANCE: Record<AdminState, ListFilters["relevance"]> = {
  draft: "relevant",
  published: "all",
  rejected: "all",
  removed: "all",
};
export const defaultRelevance = (state: AdminState): ListFilters["relevance"] => DEFAULT_RELEVANCE[state];

export const defaultFilters = (state: AdminState): ListFilters => ({
  relevance: defaultRelevance(state),
  group: "",
  origin: "all",
  title: "",
});

/**
 * URL of a tab/page of the admin list. Left out: page 1, the default tab (the review queue), and every filter at its
 * default.
 */
export function adminListHref(state: AdminState, page = 1, filters: Partial<ListFilters> = {}) {
  const { relevance, group, origin, title } = { ...defaultFilters(state), ...filters };
  const params = new URLSearchParams();
  if (state !== "draft") params.set("state", state);
  if (relevance !== defaultRelevance(state)) params.set("relevance", relevance);
  if (group) params.set("group", group);
  if (origin !== "all") params.set("origin", origin);
  if (title?.trim()) params.set("title", title.trim());
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/admin/posts${qs ? `?${qs}` : ""}`;
}

/** Reads `?state&page&relevance&group&origin&title`, falling back to the review queue, page 1 and the tab's default filters. */
export function parseListParams(sp: Record<string, string | string[] | undefined>) {
  const text = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : "");
  const state = ADMIN_STATES.some((s) => s.value === text("state")) ? (text("state") as AdminState) : "draft";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const relevance = text("relevance");
  const origin = text("origin");
  const filters: ListFilters = {
    relevance: relevance === "all" || relevance in RELEVANCE_LABEL ? (relevance as ListFilters["relevance"]) : defaultRelevance(state),
    group: text("group"),
    origin: origin in POST_ORIGIN_LABEL ? (origin as PostOrigin) : "all",
    title: text("title").trim(),
  };
  return { state, page, filters };
}

/** Whether the list shows less than everything in its tab. */
export const isFiltered = (filters: ListFilters) =>
  filters.relevance !== "all" || filters.group !== "" || filters.origin !== "all" || Boolean(filters.title?.trim());
