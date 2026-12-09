"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { Brand } from "@/components/layout/brand";
import { SuggestButton } from "@/features/suggest/components/suggest-button";

/** The landing pages, in menu order. */
export const LANDING_NAV = [
  { href: "/", label: "Trang chủ" },
  { href: "/gioi-thieu", label: "Giới thiệu" },
  { href: "/huong-dan", label: "Hướng dẫn" },
  { href: "/chu-de", label: "Các kiểu vụ việc" },
  { href: "/faq", label: "Hỏi đáp" },
] as const;

/**
 * Sticky header of the landing pages: brand, the links between them, and "Đề xuất vụ việc". Below `lg` the links
 * collapse into a drawer. The search and post pages keep `TopBar`, which carries the search box instead.
 */
export function LandingHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line-warm/70 bg-canvas/90 backdrop-blur">
      {/* The same gutters as a Band, so the brand sits on the vertical rule the cards' left edges follow */}
      <div className="flex w-full items-center gap-2 px-4 py-3 sm:gap-4 sm:px-16">
        <Brand />

        <nav aria-label="Trang giới thiệu" className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1">
            {LANDING_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`hover-patch inline-flex h-9 items-center px-3.5 text-sm ${
                      active ? "bg-line-warm font-medium text-bark" : "text-bark-soft hover:text-bark"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Below lg it lives at the bottom of the drawer instead: in the row it crowds the brand off a 375px screen */}
        <div className="ml-auto hidden lg:ml-3 lg:block">
          <SuggestButton />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? "Đóng menu" : "Mở menu"}
          className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full text-bark transition hover:bg-card lg:hidden"
        >
          {open ? <XIcon size={20} /> : <ListIcon size={20} />}
        </button>
      </div>

      {open && (
        <nav id="landing-menu" aria-label="Trang giới thiệu" className="border-t border-line-warm/70 lg:hidden">
          <ul className="w-full px-4 py-2 sm:px-16">
            {LANDING_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    // -mx-3 + px-3: the tinted patch reaches past the text, but the text itself starts on the gutter
                    className={`-mx-3 block rounded-xl px-3 py-2.5 text-[15px] transition ${
                      active ? "bg-card font-semibold text-flame-ink" : "text-bark-soft hover:text-bark"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            {/* The one action of the header, at the end of the menu where it has room for its words */}
            <li className="mt-1 border-t border-line-warm/70 pt-3 pb-1">
              <SuggestButton />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
