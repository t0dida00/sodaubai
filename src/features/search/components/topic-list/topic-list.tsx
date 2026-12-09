"use client";

import { CaretDownIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CATEGORY_LIST, type CategoryValue, PINNED_CATEGORIES } from "@/lib/categories";
import { searchHref } from "@/lib/search-params";
import type { TopicCount } from "@/types/post";

/**
 * Topics on the home page: only the topics that have posts (`topics`, from /api/meta), nothing at all when there are
 * none. Shows the first ones; "Tất cả chủ đề" expands the rest in place, continuing on the same row and revealing
 * chips one by one, without navigating. With few topics there is nothing to expand.
 */
export function TopicList({ topics }: { topics: TopicCount[] }) {
  // Known topics only, in the order of the topic list
  const withPosts = new Set(topics.filter((t) => t.count > 0).map((t) => t.value));
  const list = CATEGORY_LIST.filter((c) => withPosts.has(c.value));
  const PINNED = list.slice(0, PINNED_CATEGORIES + 1);
  const REST = list.slice(PINNED_CATEGORIES + 1);

  const [open, setOpen] = useState(false);
  const panelId = useId();
  // The expand button follows the popular topics; the collapse button follows the last topic.
  // On click, focus moves to the newly shown button so keyboard users don't get lost.
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  useEffect(() => {
    if (!toggled.current) return;
    (open ? closeRef : openRef).current?.focus({ preventScroll: open });
  }, [open]);
  const toggle = () => {
    toggled.current = true;
    setOpen((v) => !v);
  };

  if (list.length === 0) return null;

  return (
    <section aria-labelledby={`${panelId}-title`} className="mt-5 w-full">
      <h2 id={`${panelId}-title`} className="text-sm font-medium text-ink">
        Xem theo chủ đề
      </h2>
      {/* A single list: when expanded, the remaining topics follow right after the last popular topic */}
      <ul id={panelId} className="mt-2 flex flex-wrap justify-start gap-2">
        {PINNED.map((c) => (
          <li key={c.value}>
            <TopicLink value={c.value} label={c.label} />
          </li>
        ))}
        {!open && REST.length > 0 && (
          <li>
            <ToggleButton ref={openRef} open={false} controls={panelId} onClick={toggle}>
              Tất cả chủ đề ({list.length})
            </ToggleButton>
          </li>
        )}
        {open && REST.length > 0 && (
          <>
            {REST.map((c, i) => (
              // Reveal chips one by one (see .topic-enter in globals.css)
              <li key={c.value} className="topic-enter" style={{ animationDelay: `${Math.min(i * 20, 340)}ms` }}>
                <TopicLink value={c.value} label={c.label} />
              </li>
            ))}
            <li className="topic-enter" style={{ animationDelay: "360ms" }}>
              <ToggleButton ref={closeRef} open controls={panelId} onClick={toggle}>
                Thu gọn
              </ToggleButton>
            </li>
          </>
        )}
      </ul>
    </section>
  );
}

function ToggleButton({
  ref,
  open,
  controls,
  onClick,
  children,
}: {
  ref: React.Ref<HTMLButtonElement>;
  open: boolean;
  controls: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controls}
      className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-sm font-medium text-brand-dark transition hover:bg-blip focus-visible:outline-2 focus-visible:outline-brand"
    >
      {children}
      <CaretDownIcon size={14} weight="bold" className={open ? "rotate-180" : ""} />
    </button>
  );
}

function TopicLink({ value, label }: { value: CategoryValue; label: string }) {
  return (
    <Link
      href={searchHref({ category: value, range: "all" })}
      className="inline-flex h-9 items-center rounded-full bg-surface px-3.5 text-sm text-ink transition hover:bg-blip hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {label}
    </Link>
  );
}
