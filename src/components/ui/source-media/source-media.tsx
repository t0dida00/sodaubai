"use client";

import { useCallback, useState, type ComponentPropsWithoutRef } from "react";

/**
 * An image or video has two addresses: the source's own (`src`, used first) and our stored copy (`fallback`, used when
 * the source's address no longer works: a deleted post, an expired link). Returns the address to use now and the props
 * that notice the failure.
 *
 * `attach` (the element's ref) covers a failure that happened before React attached `onError` (server-rendered markup whose image already
 * failed while the page was loading).
 */
export function useSourceWithFallback(src: string | undefined, fallback: string | undefined) {
  // The address that failed, so a new `src` starts again from the source
  const [failed, setFailed] = useState<string | null>(null);
  const useFallback = Boolean(fallback) && failed === src;

  const onError = useCallback(() => setFailed(src ?? null), [src]);
  const attach = useCallback(
    (el: HTMLImageElement | HTMLVideoElement | null) => {
      if (!el || !src || !fallback) return;
      const broken = el instanceof HTMLImageElement ? el.complete && el.naturalWidth === 0 : el.error != null;
      // Only when the element is still showing the source's address
      if (broken && el.getAttribute("src") === src) setFailed(src);
    },
    [src, fallback],
  );

  return { src: useFallback ? fallback : src, onError, attach };
}

type ImageProps = Omit<ComponentPropsWithoutRef<"img">, "src" | "onError"> & { src?: string; fallbackSrc?: string };

/** `<img>` that shows the source's file and switches to our stored copy when the source fails. */
export function SourceImage({ src, fallbackSrc, alt = "", ...rest }: ImageProps) {
  const { src: shown, onError, attach } = useSourceWithFallback(src, fallbackSrc);
  // eslint-disable-next-line @next/next/no-img-element -- crawled media of any size and host, shown as it is
  return <img {...rest} alt={alt} src={shown} onError={onError} ref={attach} />;
}

type VideoProps = Omit<ComponentPropsWithoutRef<"video">, "src" | "onError"> & { src?: string; fallbackSrc?: string };

/** `<video>` that plays the source's file and switches to our stored copy when the source fails. */
export function SourceVideo({ src, fallbackSrc, ...rest }: VideoProps) {
  const { src: shown, onError, attach } = useSourceWithFallback(src, fallbackSrc);
  return <video {...rest} src={shown} onError={onError} ref={attach} />;
}
