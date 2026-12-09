"use client";

import { ArrowUpRightIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { formatDateTime } from "@/lib/format";
import type { MediaItem, PostDetail } from "@/types/post";
import { MediaViewer } from "@/components/ui/media-viewer";
import { SourceImage } from "@/components/ui/source-media";

/** Posts longer than this threshold are collapsed with a "Xem thêm" button. */
export const COLLAPSE_AT = 300;
/** The image grid shows at most 5 tiles; the last tile shows "+N" for the rest. */
export const MAX_TILES = 5;

/** Archived copy of the original post, presented like a group post. No frame: a thin rule on top like every other section. */
export function PostCard({ post }: { post: PostDetail }) {
  return (
    <article className="min-w-0 border-t border-line pt-3">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">
            {/* The poster's name as on the original; a post crawled without one only names its group; a page's own post names the page once */}
            {post.author === post.source.group ? (
              post.author
            ) : (
              <>
                {post.author || "Bài đăng"} <span className="font-normal text-muted">trong</span> {post.source.group}
              </>
            )}
          </p>
          <p className="text-[13px] text-muted">{formatDateTime(post.postedAt)}</p>
        </div>
        <a
          href={post.source.url}
          target="_blank"
          rel="ugc nofollow noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 py-1 text-sm font-medium text-brand-dark hover:underline"
        >
          Bài gốc <ArrowUpRightIcon size={12} weight="bold" />
        </a>
      </header>

      <PostContent text={post.content} />

      {post.media.length > 0 && <MediaCollage media={post.media} />}

      <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">
        Nội dung{post.media.length > 0 && ", ảnh và video"} được giữ nguyên như bài gốc.
      </p>
    </article>
  );
}

function PostContent({ text }: { text: string }) {
  const long = text.length > COLLAPSE_AT;
  const [expanded, setExpanded] = useState(false);
  const shown = long && !expanded ? `${text.slice(0, COLLAPSE_AT).trimEnd()}…` : text;

  return (
    <div className="pt-4 text-[15px] leading-relaxed text-ink">
      {shown.split("\n").map((line, i) => (
        <p key={i} className="mt-1 first:mt-0">
          {line}
        </p>
      ))}
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-1 font-semibold text-ink hover:underline"
        >
          {expanded ? "Thu gọn" : "Xem thêm"}
        </button>
      )}
    </div>
  );
}

/**
 * The post's images and videos, one under the other at the full width of the post. Each is shown whole, at its own
 * proportions: nothing is cropped (very tall ones are capped in height and letterboxed). At most MAX_TILES are
 * shown; the last one carries "+N" for the rest. Click one to open the viewer.
 */
function MediaCollage({ media }: { media: MediaItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const tiles = media.slice(0, MAX_TILES);
  const hidden = media.length - tiles.length;
  const n = tiles.length;

  return (
    <div className="pt-4">
      <div className="flex flex-col gap-0.5 overflow-hidden rounded" aria-label={`${media.length} ảnh và video`}>
        {tiles.map((m, i) => {
          const overflow = hidden > 0 && i === n - 1;
          const label = m.type === "video" ? "Phát video" : overflow ? `Xem thêm ${hidden} ảnh` : `Xem ảnh ${i + 1}`;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={label}
              // The frame takes the image's own proportions when the crawler knows them; otherwise the image's natural height
              style={m.width > 0 && m.height > 0 ? { aspectRatio: `${m.width} / ${m.height}` } : undefined}
              className="relative max-h-[640px] min-h-40 w-full overflow-hidden bg-surface focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
            >
              {/* The source's file first; our stored copy when it no longer loads */}
              <SourceImage
                src={m.type === "video" ? (m.poster ?? m.fallbackPoster ?? "") : m.src}
                fallbackSrc={m.type === "video" ? m.fallbackPoster : m.fallbackSrc}
                loading="lazy"
                className="size-full max-h-[640px] object-contain"
              />
              {m.type === "video" && !overflow && (
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid size-12 place-items-center rounded-full bg-black/60 text-white">
                    <PlayIcon size={22} weight="fill" />
                  </span>
                </span>
              )}
              {overflow && (
                <span className="absolute inset-0 grid place-items-center bg-black/55 text-2xl font-semibold text-white">
                  +{hidden}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {open !== null && (
        <MediaViewer media={media} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
