"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchPosts } from "@/lib/api";
import type { PostsQuery } from "@/types/post";

export const postsKeys = {
  all: ["posts"] as const,
  list: (q: PostsQuery) => [...postsKeys.all, q] as const,
};

export function usePosts(query: PostsQuery) {
  return useQuery({
    queryKey: postsKeys.list(query),
    queryFn: ({ signal }) => fetchPosts(query, signal),
    placeholderData: keepPreviousData,
  });
}
