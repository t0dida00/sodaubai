"use client";

import { ArrowLeftIcon } from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORY_LABEL } from "@/lib/constants";
import { AI_ENABLED } from "@/lib/features";
import { formatDateTime } from "@/lib/format";
import { useFilterStore } from "@/features/search/store/filter-store";
import type { Post, PostDetail } from "@/types/post";
import { TagChip } from "@/components/ui/tag-chip";
import { Section } from "@/components/ui/section";
import { PostCard } from "@/features/posts/components/post-card";
import { RelatedPosts } from "@/features/posts/components/related-posts";
import { VerifiedLinks } from "@/features/posts/components/verified-links";

/**
 * Post detail page, laid out like a news article on a white background, with no frames:
 * title (serif) → [original post | right column: AI summary, archive info] → references → related posts.
 * Sections are separated by a thin gray rule above each section title (see Section).
 *
 * Data is passed from the server (page.tsx), so all content is in the prerendered HTML — needed for SEO.
 * It's a client component only because the "Quay lại kết quả" button reads the last search from the store.
 */
export function PostDetailView({ post, related }: { post: PostDetail; related: Post[] }) {
  const backHref = useFilterStore((s) => s.lastSearchHref);
  const category = post.categories[0] ? CATEGORY_LABEL[post.categories[0]] : "Khác";

  return (
    <>
      <Link
        href={backHref}
        className="mt-5 inline-flex items-center gap-1.5 py-1 pr-2 text-sm font-medium text-muted hover:text-ink hover:underline"
      >
        <ArrowLeftIcon size={14} weight="bold" /> Quay lại kết quả
      </Link>

      <header className="mt-5 max-w-[820px]">
        <div className="flex flex-wrap gap-2">
          {post.tags.map((t) => (
            <TagChip key={t} label={t} />
          ))}
        </div>
        <h1 className="mt-3 font-serif text-[26px] font-bold leading-[1.25] text-ink sm:text-[34px]">{post.summary}</h1>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <Meta label="Khu vực">{post.location}</Meta>
          {post.subject && <Meta label="Liên quan">{post.subject.name}</Meta>}
        </dl>
      </header>

      <div className="mt-8 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <PostCard post={post} />

        <aside className="space-y-10">
          {AI_ENABLED && (
            <Section title="Tóm tắt của AI">
              <p className="mt-3 text-[15px] leading-relaxed text-ink">{post.aiSummary.text}</p>
              <p className="mt-2 text-[13px] text-muted">Loại: {category}.</p>
            </Section>
          )}
          <Section title="Thông tin lưu trữ">
            <dl className="mt-1 divide-y divide-line text-[13px]">
              <Row label="Crawl lần đầu">{formatDateTime(post.archive.firstCrawledAt)}</Row>
              <Row label="Cập nhật gần nhất">{formatDateTime(post.archive.lastUpdatedAt)}</Row>
              <Row label="Mã bài">{post.archive.externalId}</Row>
              <Row label="Bài gốc còn tồn tại">{post.archive.originalExists ? "Còn" : "Đã gỡ"}</Row>
            </dl>
            {/* People named in the post can ask for it to be taken down (privacy policy, section 6) */}
            <Link
              href={`/posts/${post.id}/takedown`}
              rel="nofollow"
              className="mt-3 inline-block text-[13px] font-medium text-brand-dark hover:underline"
            >
              Yêu cầu gỡ bài
            </Link>
          </Section>
        </aside>
      </div>

      <VerifiedLinks links={post.verifiedLinks} />
      <RelatedPosts posts={related} />
    </>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-1">
      <dt>{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="whitespace-nowrap text-right text-ink">{children}</dd>
    </div>
  );
}
