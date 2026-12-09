"use client";

import { useEffect, useRef } from "react";
import { useSearchNavigate, useSearchQuery } from "@/features/search/hooks/use-search";
import { useMeta } from "@/hooks/use-meta";
import { CATEGORIES, SORT_ORDERS, TIME_RANGES } from "@/lib/constants";
import { Select } from "@/components/ui/select";

/**
 * Filter row below the search bar: horizontally scrolling topics (like search engine tabs), time range and sort. The
 * topics are those that have published posts (`/api/meta`), nothing hard-coded: "Tất cả" is always there, and the
 * topic in the URL stays shown even without posts so the selection is visible.
 */
export function FilterBar() {
  const query = useSearchQuery();
  const navigate = useSearchNavigate();
  const { data: meta } = useMeta();
  const withPosts = new Set(meta?.topics.map((t) => t.value) ?? []);
  const topics = CATEGORIES.filter((c) => c.value === "all" || c.value === query.category || withPosts.has(c.value));
  const activeRef = useRef<HTMLButtonElement>(null);

  // The selected topic is always kept in view, not hidden by the right-edge fade
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({
      block: "nearest",
      inline: "center",
      behavior: "smooth",
    });
  }, [query.category]);

  return (
    // Sits directly under the top bar and continues it: the same canvas, not the lighter cream of a panel
    <div className="border-b border-line bg-canvas">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 pb-2.5 pt-1 sm:px-8 lg:flex-row lg:items-center lg:gap-6 lg:py-1">
        <div className="min-w-0 flex-1">
          <div
            role="radiogroup"
            aria-label="Lọc theo chủ đề"
            // Right edge fades to hint at more topics; the mask is on the chip row itself (no white overlay) so hovered
            // or selected chips fade evenly instead of being hard-cut. pr-10 lets the last chip clear the fade when fully scrolled.
            className="-mx-1 flex gap-1 overflow-x-auto pl-1 pr-10 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] [scroll-padding-inline:2.5rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {topics.map((c) => {
              const active = c.value === query.category;
              return (
                <button
                  key={c.value}
                  ref={active ? activeRef : undefined}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => navigate({ category: c.value }, query, "replace")}
                  // Section-menu-style tabs: bold text and blue underline for the selected item, no background
                  className={`h-9 shrink-0 border-b-2 px-2.5 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
                    active ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
        {/* Divider between topics and filters */}
        <div aria-hidden data-testid="filter-divider" className="hidden h-7 w-px shrink-0 bg-line-strong lg:block" />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Select
            label="Thời gian"
            value={query.range}
            options={TIME_RANGES}
            onChange={(range) => navigate({ range }, query, "replace")}
          />
          <Select
            label="Sắp xếp"
            value={query.sort}
            options={SORT_ORDERS}
            onChange={(sort) => navigate({ sort }, query, "replace")}
          />
        </div>
      </div>
    </div>
  );
}
