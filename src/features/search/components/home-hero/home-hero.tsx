"use client";

import { SuggestButton } from "@/features/suggest/components/suggest-button";
import Link from "next/link";
import { useMeta } from "@/hooks/use-meta";
import { formatDate, formatTime } from "@/lib/format";
import { searchHref } from "@/lib/search-params";
import { Brand } from "@/components/layout/brand";
import { SearchBox } from "@/features/search/components/search-box";
import { TopicList } from "@/features/search/components/topic-list";
import { TrackedGroups } from "@/features/search/components/tracked-groups";

export function HomeHero() {
  const { data } = useMeta();

  // Vertically centered on screen: equal space above and below (the footer sits below the first screen)
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[680px] flex-col items-center justify-center px-4 py-12">
      <Brand size="lg" />
      <p className="mt-3 text-center text-[15px] text-muted">
        Tra trước khi chuyển khoản: shop, page hay khu vực này đã có ai kể chuyện chưa?
      </p>

      <div className="mt-8 w-full">
        <SearchBox size="hero" />
      </div>
      <p className="mt-3 w-full text-sm text-muted">
        Biết một vụ việc chưa có ở đây? <SuggestButton />
      </p>

      {/* Keywords and topics come from the published posts: neither shows while there are no posts */}
      {data && data.keywords.length > 0 && (
        <section aria-labelledby="keywords" className="mt-7 w-full">
          <h2 id="keywords" className="text-sm font-medium text-ink">
            Đang được nhắc đến
          </h2>
          <ul className="mt-2 flex flex-wrap justify-start gap-2">
            {data.keywords.map((t) => (
              <li key={t}>
                <Link
                  href={searchHref({ q: t, range: "all" })}
                  onClick={() => countClick(t)}
                  className="inline-flex h-9 items-center rounded-full bg-surface px-3.5 text-sm font-medium text-ink transition hover:bg-blip hover:text-brand-dark"
                >
                  {t}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && <TopicList topics={data.topics} />}

      {/* No published post yet (topics come from the published posts): say so instead of showing empty blocks */}
      {data && data.topics.length === 0 && (
        <p role="status" className="mt-7 w-full text-sm text-muted">
          Chưa có bài viết nào được đăng. Từ khóa và chủ đề sẽ hiện ở đây khi có bài.
        </p>
      )}

      {data && (
        <>
          <TrackedGroups groups={data.groups} />
          {data.lastUpdated && (
            <p className="mt-2 w-full text-[13px] text-muted">
              Cập nhật lúc {formatTime(data.lastUpdated)} ngày {formatDate(data.lastUpdated)}.
            </p>
          )}
        </>
      )}
    </main>
  );
}

/** Counts a click on a suggested keyword; keepalive lets it finish while the page navigates. Never shown when it fails. */
function countClick(keyword: string) {
  fetch("/api/keyword-click", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ keyword }),
    keepalive: true,
  }).catch(() => {});
}
