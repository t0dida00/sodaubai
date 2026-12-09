"use client";

import { PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { MediaViewer } from "@/components/ui/media-viewer";
import { SourceImage } from "@/components/ui/source-media";
import type { AdminMediaItem } from "@/types/admin";

/**
 * The post's images and videos exactly as crawled, as a row of previews. Clicking one opens it in the fullscreen
 * viewer (zoom, play, previous/next). Renders nothing when there are none.
 */
export function MediaList({ media }: { media: AdminMediaItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (media.length === 0) return null;
  return (
    <>
      <ul aria-label="Images and videos of the post" className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {media.map((m, i) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={m.type === "video" ? `Play video ${i + 1}` : `Enlarge image ${i + 1}`}
              className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-md bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {(m.type === "image" || m.poster) && (
                // The source's file first; our stored copy when it no longer loads
                <SourceImage
                  src={m.type === "image" ? m.src : m.poster}
                  fallbackSrc={m.type === "image" ? m.fallbackSrc : m.fallbackPoster}
                  alt=""
                  className="size-full object-cover transition duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              )}
              {m.type === "video" && (
                <PlayIcon size={22} weight="fill" aria-hidden className="absolute inset-0 m-auto text-white drop-shadow" />
              )}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && <MediaViewer media={media} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} lang="en" />}
    </>
  );
}
