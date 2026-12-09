"use client";

import {
  ArticleIcon,
  BroadcastIcon,
  CaretDownIcon,
  GearSixIcon,
  HandPalmIcon,
  PulseIcon,
  RobotIcon,
  SquaresFourIcon,
  UserGearIcon,
  type Icon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { MONITOR_TABS } from "@/lib/constants";
import { AI_ENABLED } from "@/lib/features";

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Sub-pages, shown as a tree under the item. */
  children?: { href: string; label: string }[];
}

/** Sidebar items, in display order. "AI Automation" only while AI_ENABLED. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: SquaresFourIcon },
  { href: "/admin/posts", label: "Posts", icon: ArticleIcon },
  { href: "/admin/channels", label: "Channels", icon: BroadcastIcon },
  ...(AI_ENABLED ? [{ href: "/admin/automation", label: "AI Automation", icon: RobotIcon }] : []),
  { href: "/admin/takedowns", label: "Revoke requests", icon: HandPalmIcon },
  { href: "/admin/bots", label: "Bot account", icon: UserGearIcon },
  {
    href: "/admin/monitor",
    label: "Monitor",
    icon: PulseIcon,
    children: MONITOR_TABS.map((t) => ({ href: `/admin/monitor/${t.value}`, label: t.label })),
  },
  { href: "/admin/settings", label: "Settings", icon: GearSixIcon },
];

/**
 * The item a path belongs to: the dashboard only on /admin itself, the others for their whole subtree; a sub-page
 * rather than its parent when one matches.
 */
export function activeHref(pathname: string) {
  const hrefs = NAV_ITEMS.flatMap((item) => [item.href, ...(item.children ?? []).map((c) => c.href)]);
  const match = hrefs.filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)));
  return match.sort((a, b) => a.length - b.length).at(-1) ?? null;
}

/**
 * The sidebar links; `badges` puts a small count after an item (e.g. drafts waiting for review). An item with
 * sub-pages is a group: its whole row collapses or expands them (expanded by default while one of them is open,
 * collapsed otherwise; an editor's choice stays while they move between pages).
 */
export function NavLinks({ active, badges = {} }: { active: string | null; badges?: Record<string, ReactNode> }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV_ITEMS.map(({ href, label, icon: ItemIcon, children }) => {
        const current = href === active;
        // A parent is highlighted (without being the current page) while one of its sub-pages is open
        const open = current || Boolean(children?.some((c) => c.href === active));
        const showChildren = expanded[href] ?? open;
        const listId = `nav-${href.replaceAll("/", "-")}`;
        const rowClass = `flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-2 focus-visible:outline-brand ${
          current ? "bg-surface font-semibold text-ink" : open ? "font-semibold text-ink hover:bg-surface" : "text-muted hover:bg-surface hover:text-ink"
        }`;
        const content = (
          <>
            <ItemIcon size={20} weight={open ? "fill" : "regular"} aria-hidden className={open ? "text-brand" : ""} />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {badges[href]}
          </>
        );
        return (
          <li key={href}>
            {children ? (
              // A group: the whole row opens or closes its sub-pages
              <button
                type="button"
                aria-expanded={showChildren}
                aria-controls={listId}
                onClick={() => setExpanded((e) => ({ ...e, [href]: !showChildren }))}
                className={rowClass}
              >
                {content}
                <CaretDownIcon size={14} weight="bold" aria-hidden className={`shrink-0 text-muted transition-transform ${showChildren ? "" : "-rotate-90"}`} />
              </button>
            ) : (
              <Link href={href} aria-current={current ? "page" : undefined} className={rowClass}>
                {content}
              </Link>
            )}
            {children && showChildren && (
              <ul id={listId} aria-label={label} className="mt-0.5 ml-[21px] flex flex-col gap-0.5 border-l border-line pl-3">
                {children.map((child) => {
                  const childCurrent = child.href === active;
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        aria-current={childCurrent ? "page" : undefined}
                        className={`flex h-9 items-center rounded-lg px-3 text-[14px] transition focus-visible:outline-2 focus-visible:outline-brand ${
                          childCurrent ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink"
                        }`}
                      >
                        <span className="min-w-0 flex-1 truncate">{child.label}</span>
                        {badges[child.href]}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** NavLinks with the current page highlighted. Reads the URL, so it must sit inside <Suspense> (see AdminShell). */
export function ActiveNavLinks({ badges }: { badges?: Record<string, ReactNode> }) {
  return <NavLinks active={activeHref(usePathname())} badges={badges} />;
}
