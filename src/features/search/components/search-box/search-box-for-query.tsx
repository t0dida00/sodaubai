"use client";

import { useSearchQuery } from "@/features/search/hooks/use-search";
import { SearchBox } from "./search-box";

/** Search box on the results page: searches as you type (debounced), keeping the selected topic, time range and sort. */
export function SearchBoxForQuery() {
  const query = useSearchQuery();
  return <SearchBox base={query} live />;
}
