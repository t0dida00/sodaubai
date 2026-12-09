"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { fromSearchParams, searchHref } from "@/lib/search-params";
import type { PostsQuery } from "@/types/post";

/** Current filters, read from the URL. */
export function useSearchQuery(): PostsQuery {
  const sp = useSearchParams();
  return useMemo(() => fromSearchParams(sp), [sp]);
}

/**
 * Navigates to the results page with new filters. Changing the query pushes a new history entry (Back works);
 * changing other filters replaces the current entry. Every filter change resets to page 1 unless `next` specifies a page.
 */
export function useSearchNavigate() {
  const router = useRouter();
  return useCallback(
    (next: Partial<PostsQuery>, base: Partial<PostsQuery> = {}, mode: "push" | "replace" = "push") => {
      router[mode](searchHref({ ...base, page: 1, ...next }), {
        scroll: mode === "push",
      });
    },
    [router],
  );
}
