"use client";

import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { MediaItem } from "@/types/post";
import { SourceImage, SourceVideo } from "../source-media";

interface MediaViewerProps {
  media: MediaItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** Language of the labels: Vietnamese on the public site (default), English in the admin. */
  lang?: "vi" | "en";
}

const LABELS = {
  vi: { image: (n: number) => `Ảnh ${n}`, dialog: "Xem ảnh và video", zoomOut: "Thu nhỏ", zoomIn: "Phóng to", close: "Đóng", prev: "Ảnh trước", next: "Ảnh sau" },
  en: { image: (n: number) => `Image ${n}`, dialog: "Images and videos", zoomOut: "Zoom out", zoomIn: "Zoom in", close: "Close", prev: "Previous", next: "Next" },
};

/** Fullscreen image/video viewer: zoom images, play videos, navigate with buttons or ← → keys, Esc to close. */
export function MediaViewer({ media, index, onIndexChange, onClose, lang = "vi" }: MediaViewerProps) {
  const t = LABELS[lang];
  const item = media[index];
  const count = media.length;
  const closeRef = useRef<HTMLButtonElement>(null);
  // Zoom state is tied to the current image; switching images resets to fit-to-frame
  const [zoomedId, setZoomedId] = useState<string | null>(null);
  const zoomed = zoomedId === item.id;

  const go = (delta: number) => onIndexChange((index + delta + count) % count);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && count > 1) onIndexChange((index - 1 + count) % count);
      else if (e.key === "ArrowRight" && count > 1) onIndexChange((index + 1) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onClose, onIndexChange]);

  const label = item.type === "video" ? "Video" : t.image(index + 1);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t.dialog}: ${label}`}
      className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <span className="text-sm tabular-nums text-white/80" aria-live="polite">
          {index + 1} / {count}
        </span>
        <div className="flex items-center gap-1">
          {item.type === "image" && (
            <button
              type="button"
              onClick={() => setZoomedId(zoomed ? null : item.id)}
              aria-label={zoomed ? t.zoomOut : t.zoomIn}
              aria-pressed={zoomed}
              className="grid size-10 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              {zoomed ? <MagnifyingGlassMinusIcon size={22} /> : <MagnifyingGlassPlusIcon size={22} />}
            </button>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-10 place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            <XIcon size={22} />
          </button>
        </div>
      </div>

      <div
        className={`relative flex min-h-0 flex-1 px-4 pb-6 sm:px-16 ${zoomed ? "overflow-auto" : "items-center justify-center"}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {item.type === "video" ? (
          <SourceVideo
            key={item.id}
            src={item.src}
            fallbackSrc={item.fallbackSrc}
            // A poster that fails gives no event to fall back on: our own copy is used when there is one
            poster={item.fallbackPoster ?? item.poster}
            controls
            autoPlay
            playsInline
            aria-label={label}
            className="max-h-full max-w-full rounded-md bg-black"
          />
        ) : (
          // Plain <img>: the image must show at its original size when zoomed
          <SourceImage
            key={item.id}
            src={item.src}
            fallbackSrc={item.fallbackSrc}
            alt={label}
            width={item.width}
            height={item.height}
            onClick={() => setZoomedId(zoomed ? null : item.id)}
            className={
              zoomed ? "m-auto max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"
            }
            style={zoomed ? { width: item.width * 1.5, height: "auto" } : { width: "auto", height: "auto" }}
          />
        )}
      </div>

      {count > 1 && (
        <>
          <NavButton side="left" label={t.prev} onClick={() => go(-1)} />
          <NavButton side="right" label={t.next} onClick={() => go(1)} />
        </>
      )}
    </div>,
    document.body,
  );
}

function NavButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  const Icon = side === "left" ? CaretLeftIcon : CaretRightIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      <Icon size={22} weight="bold" />
    </button>
  );
}
