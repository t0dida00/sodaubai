"use client";

import {
  ArrowClockwiseIcon,
  ArrowUpRightIcon,
  CalendarBlankIcon,
  CrosshairIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePosts } from "@/features/search/hooks/use-posts";
import { useSearchQuery } from "@/features/search/hooks/use-search";
import { useSearchLog } from "@/features/search/hooks/use-search-log";
import { CATEGORY_LABEL, SORT_ORDERS, TIME_RANGES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { searchHref } from "@/lib/search-params";
import type { Post, PostsQuery, PostsResponse } from "@/types/post";
import { TagChip } from "@/components/ui/tag-chip";
import { Highlighted } from "@/components/ui/highlighted";
import { State } from "@/components/ui/state";
import { Pagination, pageCount } from "@/components/ui/pagination";
import { GroupLogo } from "@/components/ui/group-logo";

export function ResultsList() {
  const query = useSearchQuery();
  const { data, isPending, isError, error, refetch, isFetching } = usePosts(query);
  useSearchLog(query.q);

  return (
    // Full width and centered
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8">
      <div className="min-w-0">
        {/* Main page heading for screen readers and search engines; visually the summary line below is enough */}
        <h1 className="sr-only">Kết quả tìm kiếm{query.q ? ` cho “${query.q}”` : ""}</h1>
        {data && <Summary query={query} data={data} />}

        {isPending ? (
          <ResultSkeleton />
        ) : isError ? (
          <State
            icon={<WarningCircleIcon size={28} />}
            title="Không tải được kết quả"
            text={error.message}
            action={
              <button
                onClick={() => refetch()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-surface"
              >
                <ArrowClockwiseIcon size={16} /> Thử lại
              </button>
            }
          />
        ) : data.items.length === 0 ? (
          <NoResults query={query} />
        ) : (
          <>
            <ol
              // Numbering continues across pages: page 2 starts at 11
              start={offset(data) + 1}
              className={`mt-2 transition-opacity ${isFetching ? "opacity-60" : ""}`}
              aria-busy={isFetching}
              aria-label="Kết quả tìm kiếm"
            >
              {data.items.map((post, i) => (
                <ResultItem key={post.id} post={post} q={query.q} index={offset(data) + i + 1} />
              ))}
            </ol>
            <Pagination
              href={(n) => searchHref({ ...query, page: n })}
              page={data.page}
              count={pageCount(data)}
              from={offset(data) + 1}
              to={offset(data) + data.items.length}
            />
          </>
        )}
      </div>
    </div>
  );
}

const offset = (data: PostsResponse) => (data.page - 1) * data.pageSize;

function Summary({ query, data }: { query: PostsQuery; data: PostsResponse }) {
  const range = TIME_RANGES.find((r) => r.value === query.range)!.label.toLowerCase();
  const sort = SORT_ORDERS.find((s) => s.value === query.sort)!.caption;
  const topic = query.category !== "all" ? ` thuộc chủ đề ${CATEGORY_LABEL[query.category]}` : "";
  return (
    <p className="text-[13px] text-muted" aria-live="polite">
      {data.matched} bài{query.q ? ` cho “${query.q}”` : ""}
      {topic}, {query.range === "all" ? "mọi thời gian" : range},{" "}
      {/* Multiple terms: the API ranks exact-phrase matches first */}
      {query.q.trim().includes(" ") ? `khớp nguyên cụm từ trước, rồi ${sort}` : sort}.
    </p>
  );
}

/**
 * A single result, always 3 rows for an even rhythm: source (group, date, location, original post) → title → subject and tags.
 * The whole block is clickable (the title link covers it); the "Bài gốc" link sits above the overlay so it stays separately clickable.
 */
function ResultItem({ post, q, index }: { post: Post; q: string; index: number }) {
  const titleId = `result-${post.id}`;
  return (
    <li
      // No frame or background on hover: posts are separated by thin rules, hover only changes the title color
      className="group relative grid grid-cols-[1.375rem_minmax(0,1fr)] gap-x-1.5 border-t border-line py-4 first:border-t-0"
    >
      {/* The number is already in <ol start>; this visible copy is hidden from screen readers to avoid reading it twice */}
      <span aria-hidden className="pt-0.5 text-right text-[13px] font-semibold tabular-nums leading-5 text-muted">
        {index}.
      </span>
      <article aria-labelledby={titleId} className="min-w-0 max-w-[860px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-5 text-muted">
          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
            <GroupLogo group={{ name: post.source.group, logo: post.source.logo ?? null }} size={20} />
            <Highlighted text={post.source.group} query={q} />
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarBlankIcon size={14} aria-hidden className="text-faint" />
            <time dateTime={post.postedAt}>{formatDate(post.postedAt)}</time>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPinIcon size={14} aria-hidden className="text-faint" />
            <Highlighted text={post.location} query={q} />
          </span>
          <a
            href={post.source.url}
            target="_blank"
            // User-posted social media content: don't pass page authority to the external link
            rel="ugc nofollow noopener noreferrer"
            className="relative z-10 ml-auto inline-flex items-center gap-0.5 rounded text-muted underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            Bài gốc <ArrowUpRightIcon size={12} weight="bold" aria-hidden />
          </a>
        </div>

        <h2 id={titleId} className="mt-1.5 line-clamp-3 text-[17px] font-bold leading-snug sm:line-clamp-2">
          <Link
            href={`/posts/${post.id}`}
            className="text-ink decoration-2 underline-offset-[3px] after:absolute after:inset-0 group-hover:text-brand-dark group-hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand"
          >
            <Highlighted text={post.summary} query={q} />
          </Link>
        </h2>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          {post.subject && (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-ink">
              <CrosshairIcon size={15} aria-hidden className="text-brand" />
              <span className="sr-only">Liên quan: </span>
              <Highlighted text={post.subject.name} query={q} />
            </span>
          )}
          <span className="flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <TagChip key={t} label={t} />
            ))}
          </span>
        </div>
      </article>
    </li>
  );
}

function NoResults({ query }: { query: PostsQuery }) {
  const widen = query.range !== "all" ? searchHref({ ...query, range: "all", page: 1 }) : null;
  const anyTopic = query.category !== "all" ? searchHref({ ...query, category: "all", page: 1 }) : null;
  return (
    <div className="mt-6 border-t border-line px-6 py-12 text-center">
      <MagnifyingGlassIcon size={28} className="mx-auto text-muted" />
      <p className="mt-2 font-semibold text-ink">
        Chưa có bài nào{query.q ? ` cho “${query.q}”` : ""} trong bộ lọc này
      </p>
      <p className="mt-1 text-sm text-muted">Thử từ khóa ngắn hơn, bỏ dấu, hoặc mở rộng bộ lọc.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {widen && (
          <Link
            href={widen}
            className="rounded-full bg-surface px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-blip hover:text-brand-dark"
          >
            Tìm trong mọi thời gian
          </Link>
        )}
        {anyTopic && (
          <Link
            href={anyTopic}
            className="rounded-full bg-surface px-3.5 py-1.5 text-sm font-medium text-ink hover:bg-blip hover:text-brand-dark"
          >
            Tìm ở mọi chủ đề
          </Link>
        )}
      </div>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <ol className="mt-2 animate-pulse divide-y divide-line" aria-label="Đang tải">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="grid grid-cols-[1.375rem_minmax(0,1fr)] gap-x-1.5 py-4">
          <span />
          <div className="max-w-[860px] space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="size-5 rounded-full bg-surface" />
              <div className="h-3 w-56 rounded bg-surface" />
            </div>
            <div className="h-5 w-11/12 rounded bg-surface" />
            <div className="h-5 w-40 rounded-full bg-surface" />
          </div>
        </li>
      ))}
    </ol>
  );
}
