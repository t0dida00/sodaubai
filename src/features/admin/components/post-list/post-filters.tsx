"use client";

import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Select } from "@/components/ui/select";
import { POST_ORIGIN_LABEL, RELEVANCE_LABEL } from "@/lib/constants";
import { SEARCH_DEBOUNCE_MS } from "@/lib/search-params";
import type { AdminState } from "@/types/admin";
import {
  adminListHref,
  isFiltered,
  type ListFilters,
} from "../../lib/list-params";

const ALL = { value: "all", label: "All" } as const;
const options = <T extends string>(labels: Record<T, string>) => [
  ALL,
  ...(Object.entries(labels) as [T, string][]).map(([value, label]) => ({
    value,
    label,
  })),
];
const RELEVANCE_OPTIONS = options(RELEVANCE_LABEL);
const ORIGIN_OPTIONS = options(POST_ORIGIN_LABEL);

/**
 * Filters of the posts list: words of the title, the classifier's label, the channel, how the post got in. The URL
 * holds them; a change goes back to page 1 of the current tab. The title search follows typing after a short pause.
 */
export function PostFilters({
  state,
  filters,
  channels,
}: {
  state: AdminState;
  filters: ListFilters;
  channels: { id: string; name: string }[];
}) {
  const router = useRouter();
  const change = (next: Partial<ListFilters>) =>
    router.push(adminListHref(state, 1, { ...filters, ...next }));
  // A channel named in the URL but not in the list (removed, or the list failed to load) still shows as chosen
  const channelOptions = [
    { value: "all", label: "All" },
    ...channels.map((c) => ({ value: c.id, label: c.name })),
    ...(filters.group && !channels.some((c) => c.id === filters.group)
      ? [{ value: filters.group, label: filters.group }]
      : []),
  ];
  return (
    <div
      role="group"
      aria-label="Filter posts"
      className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-3"
    >
      <TitleSearch
        value={filters.title ?? ""}
        onSearch={(title) =>
          router.replace(adminListHref(state, 1, { ...filters, title }))
        }
      />
      <Select
        label="Relevance"
        value={filters.relevance}
        options={RELEVANCE_OPTIONS}
        onChange={(relevance) => change({ relevance })}
      />
      <Select
        label="Channel"
        value={filters.group || "all"}
        options={channelOptions}
        onChange={(group) => change({ group: group === "all" ? "" : group })}
      />
      <Select
        label="Source type"
        value={filters.origin}
        options={ORIGIN_OPTIONS}
        onChange={(origin) => change({ origin })}
      />
      {isFiltered(filters) && (
        <Link
          href={adminListHref(state, 1, { relevance: "all" })}
          className="text-sm font-semibold text-brand-dark underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-brand"
        >
          Show all
        </Link>
      )}
    </div>
  );
}

/** Search box for words of the title; searches SEARCH_DEBOUNCE_MS after typing stops, Enter searches at once. */
function TitleSearch({
  value,
  onSearch,
}: {
  value: string;
  onSearch: (title: string) => void;
}) {
  const [text, setText] = useState(value);
  // The box follows the URL when it changes elsewhere (tabs, "Show all", back button)
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setText(value);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (next: string, wait: number) => {
    clearTimeout(timer.current);
    if (next.trim() === value.trim()) return;
    timer.current = setTimeout(() => onSearch(next.trim()), wait);
  };

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        search(text, 0);
      }}
      className="flex min-w-0 flex-col gap-1 text-sm text-muted sm:flex-row sm:items-center sm:gap-2"
    >
      <label htmlFor="admin-title-search">Search by title</label>
      <div className="relative sm:w-64">
        <MagnifyingGlassIcon
          size={16}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint"
        />
        <input
          id="admin-title-search"
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            search(e.target.value, SEARCH_DEBOUNCE_MS);
          }}
          placeholder="e.g. quán phở"
          className="h-9 w-full rounded-lg border border-line-strong bg-white pr-9 pl-9 text-base text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/15 [&::-webkit-search-cancel-button]:hidden"
        />
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setText("");
              search("", 0);
            }}
            className="absolute top-1/2 right-[7px] grid size-6 -translate-y-1/2 place-items-center rounded text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <XIcon size={14} />
          </button>
        )}
      </div>
    </form>
  );
}
