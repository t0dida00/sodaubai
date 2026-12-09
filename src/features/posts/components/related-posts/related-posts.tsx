import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { Post } from "@/types/post";
import { Section } from "@/components/ui/section";
import { GroupLogo } from "@/components/ui/group-logo";
import { TagChip } from "@/components/ui/tag-chip";

/**
 * Related posts (same chip, falling back to the newest posts — see getRelatedPosts). Each post uses the same row style as
 * the search results: source → title → tags; the whole row is clickable. Posts are stacked vertically, separated by thin
 * rules (like Nguồn tham khảo). Internal links between posts also help search engines.
 */
export function RelatedPosts({ posts }: { posts: Post[] }) {
  if (!posts.length) return null;
  return (
    <Section title="Bài viết tương tự" className="mt-12">
      <ul className="max-w-[820px] divide-y divide-line">
        {posts.map((p) => (
          <li key={p.id} className="group relative py-4">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-5 text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <GroupLogo group={{ name: p.source.group, logo: p.source.logo ?? null }} size={20} />
                {p.source.group}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarBlankIcon size={14} aria-hidden className="text-faint" />
                <time dateTime={p.postedAt}>{formatDate(p.postedAt)}</time>
              </span>
            </p>
            <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug">
              <Link
                href={`/posts/${p.id}`}
                className="text-ink decoration-2 underline-offset-[3px] after:absolute after:inset-0 group-hover:text-brand-dark group-hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-brand"
              >
                {p.summary}
              </Link>
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.tags.map((t) => (
                <TagChip key={t} label={t} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
