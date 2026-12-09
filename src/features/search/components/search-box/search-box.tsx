"use client";

import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { useSearchNavigate } from "@/features/search/hooks/use-search";
import { SEARCH_DEBOUNCE_MS } from "@/lib/search-params";
import { useFilterStore } from "@/features/search/store/filter-store";
import type { PostsQuery } from "@/types/post";

interface SearchBoxProps {
  size?: "hero" | "compact";
  /** Current filters — topic and time range are kept when the query changes. */
  base?: Partial<PostsQuery>;
  autoFocus?: boolean;
  /**
   * Search while typing (debounced): used on the results page. On other pages, navigation only happens on Enter,
   * so readers aren't taken away mid-read.
   */
  live?: boolean;
}

export function SearchBox({ size = "compact", base, autoFocus, live = false }: SearchBoxProps) {
  const { draft, setDraft } = useFilterStore();
  const navigate = useSearchNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hero = size === "hero";
  const currentQ = base?.q ?? "";

  const submit = (q: string) => {
    clearTimeout(timer.current);
    // On the results page, replace the URL (no new history entry); from other pages, open a new results page
    navigate({ q }, base, live ? "replace" : "push");
  };

  // Debounce: search only after the user stops typing for SEARCH_DEBOUNCE_MS, and only if the query actually changed
  useEffect(() => {
    if (!live || draft.trim() === currentQ) return;
    timer.current = setTimeout(() => navigate({ q: draft }, base, "replace"), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer.current);
  }, [live, draft, currentQ, base, navigate]);

  return (
    <form
      role="search"
      aria-label="Tìm drama"
      onSubmit={(e) => {
        e.preventDefault();
        submit(draft);
      }}
      className={`group relative flex w-full min-w-0 items-center rounded-full border border-line-strong bg-page transition focus-within:border-brand focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-brand)_18%,transparent)] hover:border-ink/60 ${
        hero ? "h-14 shadow-[0_6px_24px_-12px_rgb(23_32_27/0.25)]" : "h-11"
      }`}
    >
      <MagnifyingGlassIcon
        size={hero ? 22 : 18}
        className={`pointer-events-none shrink-0 text-muted ${hero ? "ml-5" : "ml-4"}`}
        aria-hidden
      />
      <input
        ref={inputRef}
        type="text"
        name="q"
        aria-label="Từ khóa tìm kiếm"
        autoComplete="off"
        autoFocus={autoFocus}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && draft) setDraft("");
        }}
        placeholder="Tên shop, page, sự việc hoặc khu vực"
        className={`h-full min-w-0 flex-1 bg-transparent px-3 text-ink outline-none placeholder:text-faint ${
          hero ? "text-[17px]" : "text-base" // at least 16px: Safari on iPhone zooms in on a smaller field
        }`}
      />
      {draft && (
        <button
          type="button"
          onClick={() => {
            setDraft("");
            inputRef.current?.focus();
          }}
          aria-label="Xóa nội dung tìm kiếm"
          // On its own at the edge its icon is 16px in, like the search icon on the left; before "Tìm" it sits next to the button
          className={`grid size-8 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink ${hero ? "mr-1.5" : "mr-2"}`}
        >
          <XIcon size={16} weight="bold" />
        </button>
      )}
      {/* With nothing typed, submitting opens the unfiltered results, so the button says so */}
      {hero && (
        <button
          type="submit"
          className="ml-1 mr-1.5 h-11 shrink-0 rounded-full bg-brand px-4 text-[15px] sm:px-6 font-semibold whitespace-nowrap text-white transition hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {draft.trim() ? "Tìm" : "Xem tất cả"}
        </button>
      )}
    </form>
  );
}
