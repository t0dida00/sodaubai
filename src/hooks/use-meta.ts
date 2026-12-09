"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMeta } from "@/lib/api";

/** General system info (last update, number of followed groups). */
export function useMeta() {
  return useQuery({
    queryKey: ["meta"],
    queryFn: ({ signal }) => fetchMeta(signal),
    staleTime: 5 * 60_000,
  });
}
