"use client";

import { useEffect } from "react";
import { setHash } from "../../hooks/use-hash";

/** How far below the top of the window a section's heading may be and still count as the one being read. */
const READING_LINE = 160;

/**
 * Keeps the URL's hash on the section being read as the page scrolls (#crawl, #posts…), so the sidebar marks it and
 * the address points there. The last section counts once the page is scrolled to its end, even if its heading never
 * reaches the top. Without a hash the page starts on the first section; a hash in the address is left for the
 * browser to scroll to.
 */
export function SectionSpy({ ids }: { ids: readonly string[] }) {
  useEffect(() => {
    if (!window.location.hash && ids[0]) setHash(ids[0]);
    let frame = 0;
    const update = () => {
      frame = 0;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= READING_LINE) current = id;
      }
      if (atEnd) current = ids.at(-1) ?? current;
      if (current) setHash(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);
  return null;
}
