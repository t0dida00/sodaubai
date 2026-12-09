"use client";

import { useEffect } from "react";
import { useSearchQuery } from "@/features/search/hooks/use-search";
import { searchHref } from "@/lib/search-params";
import { useFilterStore } from "@/features/search/store/filter-store";

/** Syncs URL → store: the search box shows the current query, and the search is remembered for returning from the detail page. */
export function SearchSync() {
  const query = useSearchQuery();
  const { setDraft, setLastSearchHref } = useFilterStore();
  useEffect(() => {
    setDraft(query.q);
    setLastSearchHref(searchHref(query));
  }, [query, setDraft, setLastSearchHref]);
  return null;
}
