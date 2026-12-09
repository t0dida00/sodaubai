"use client";

import { ListIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

/**
 * Places the sidebar: a fixed column from `lg` up; below that a top bar with a menu button that slides the same
 * sidebar in as a drawer. Following a link, pressing Esc or tapping outside closes the drawer.
 */
export function SidebarFrame({ brand, children }: { brand: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as Element).closest("a")) setOpen(false);
  };

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-2 lg:hidden">
        <button
          type="button"
          aria-label="Open admin menu"
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen(true)}
          className="inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
        >
          <ListIcon size={22} aria-hidden />
        </button>
        {brand}
      </div>

      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-ink/30 lg:hidden" />}

      <aside
        id="admin-sidebar"
        aria-label="Admin navigation"
        onClick={closeOnLink}
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-white transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-60 lg:shrink-0 lg:translate-x-0 ${
          open ? "translate-x-0" : "max-lg:invisible max-lg:-translate-x-full"
        }`}
      >
        {open && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute right-2 top-2 inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
          >
            <XIcon size={20} aria-hidden />
          </button>
        )}
        {children}
      </aside>
    </>
  );
}
