import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar } from "@/features/search/components/filter-bar";
import { ResultsList } from "@/features/search/components/results-list";
import { SearchBoxForQuery } from "@/features/search/components/search-box";
import { SearchSync } from "@/features/search/components/search-sync";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { TopBar } from "@/components/layout/top-bar";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kết quả tìm kiếm · Sổ Đầu Bài",
  description: SITE.description,
  // Internal search results page: not indexed (avoids duplicate/thin pages), but links to each post are still followed
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <div className="flex-1">
      {/* Filters are read from the URL in the browser, so wrap in Suspense to keep the page prerenderable */}
      <Suspense fallback={<TopBar actions={<SuggestButton />} />}>
        <SearchSync />
        <TopBar search={<SearchBoxForQuery />} actions={<SuggestButton />} />
        <FilterBar />
        <ResultsList />
      </Suspense>
    </div>
  );
}
