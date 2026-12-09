import { create } from "zustand";

/**
 * Search UI state. Applied filters live in the URL (/search?q=…) for shareable links and the Back button;
 * the store keeps client-only state: the text being typed and the last search (to return from the detail page).
 */
interface SearchUiState {
  /** Text being typed in the search box, not yet applied. */
  draft: string;
  /** Path of the most recent results, e.g. "/search?q=shop". */
  lastSearchHref: string;
  setDraft: (value: string) => void;
  setLastSearchHref: (href: string) => void;
}

export const useFilterStore = create<SearchUiState>((set) => ({
  draft: "",
  lastSearchHref: "/search",
  setDraft: (draft) => set({ draft }),
  setLastSearchHref: (lastSearchHref) => set({ lastSearchHref }),
}));
