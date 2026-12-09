"use client";

import { useEffect } from "react";
import { logSearch } from "@/lib/api";

/** How long a keyword must stay unchanged before it counts as a search (the box searches while typing). */
export const SEARCH_LOG_DELAY_MS = 2000;

// Keywords already logged in this tab: paging or changing filters does not count the same search again
const logged = new Set<string>();

/** Logs the keyword once the visitor has stopped typing; partial words typed on the way are never sent. */
export function useSearchLog(q: string) {
  useEffect(() => {
    const keyword = q.trim();
    const key = keyword.toLowerCase().replace(/\s+/g, " ");
    if (key.length < 2 || logged.has(key)) return;
    const timer = setTimeout(() => {
      logged.add(key);
      logSearch(keyword);
    }, SEARCH_LOG_DELAY_MS);
    return () => clearTimeout(timer);
  }, [q]);
}

/** Tests only: forget what was logged. */
export function resetSearchLog() {
  logged.clear();
}
