"use client";

import {
  ArticleIcon,
  BroadcastIcon,
  CaretDownIcon,
  GearSixIcon,
  HandPalmIcon,
  MegaphoneIcon,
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
import { useHash } from "../../hooks/use-hash";

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  /** Where the item's link goes, when not to `href` itself (e.g. the first section of its page). */
  target?: string;
  /** Parts of the item's page (href "<page>#<section id>"), shown as a tree under the item. */
  children?: { href: string; label: string }[];
}

/** Sidebar items, in display order. "AI Automation" only while AI_ENABLED. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: SquaresFourIcon },
  { href: "/admin/posts", label: "Posts", icon: ArticleIcon },
  { href: "/admin/channels", label: "Channels", icon: BroadcastIcon },
  ...(AI_ENABLED ? [{ href: "/admin/automation", label: "AI Automation", icon: RobotIcon }] : []),
  { href: "/admin/requests", label: "Post requests", icon: MegaphoneIcon },
  { href: "/admin/takedowns", label: "Revoke requests", icon: HandPalmIcon },
  { href: "/admin/bots", label: "Bot account", icon: UserGearIcon },
  {
    href: "/admin/monitor",
    target: `/admin/monitor#${MONITOR_TABS[0].value}`,
    label: "Monitor",
    icon: PulseIcon,
    children: MONITOR_TABS.map((t) => ({ href: `/admin/monitor#${t.value}`, label: t.label })),
  },
  { href: "/admin/settings", label: "Settings", icon: GearSixIcon },
];

/** The item a path belongs to: the dashboard only on /admin itself, the others for their whole subtree. */
export function activeHref(pathname: string) {
  const match = NAV_ITEMS.map((item) => item.href).filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`)));
  return match.sort((a, b) => a.length - b.length).at(-1) ?? null;
}

/**
 * The sidebar links; `badges` puts a small count after an item (e.g. drafts waiting for review). An item with parts
 * is a group: its link opens its page at the first section, and its caret collapses or expands the links to its
 * sections (expanded by default while its page is open, collapsed otherwise; an editor's choice stays while they move
 * between pages). The section in the URL's hash (e.g. "#posts", kept on the section being read) is marked.
 */
export function NavLinks({ active, hash = "", badges = {} }: { active: string | null; hash?: string; badges?: Record<string, ReactNode> }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV_ITEMS.map(({ href, target, label, icon: ItemIcon, children }) => {
        const current = href === active;
        // A group is highlighted while its page is open
        const open = current;
        const showChildren = expanded[href] ?? open;
        const listId = `nav-${href.replaceAll("/", "-")}`;
        const rowClass = `flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] transition focus-visible:outline-2 focus-visible:outline-brand ${
          // A group's own row is never filled: the marked section under it is
          current && !children ? "bg-surface font-semibold text-ink" : open ? "font-semibold text-ink hover:bg-surface" : "text-muted hover:bg-surface hover:text-ink"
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
              // A group: the link opens its page (and shows its sections); the caret only opens or closes them
              <div className="relative">
                <Link
                  href={target ?? href}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setExpanded((e) => ({ ...e, [href]: true }))}
                  className={`${rowClass} pr-10`}
                >
                  {content}
                </Link>
                <button
                  type="button"
                  aria-expanded={showChildren}
                  aria-controls={listId}
                  aria-label={`${showChildren ? "Hide" : "Show"} the ${label} sections`}
                  onClick={() => setExpanded((e) => ({ ...e, [href]: !showChildren }))}
                  className="absolute top-1 right-1 grid size-8 place-items-center rounded-md text-muted hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <CaretDownIcon size={14} weight="bold" aria-hidden className={`transition-transform ${showChildren ? "" : "-rotate-90"}`} />
                </button>
              </div>
            ) : (
              <Link href={href} aria-current={current ? "page" : undefined} className={rowClass}>
                {content}
              </Link>
            )}
            {children && showChildren && (
              <ul id={listId} aria-label={label} className="mt-0.5 ml-[21px] flex flex-col gap-0.5 border-l border-line pl-3">
                {children.map((child) => {
                  const childCurrent = current && hash !== "" && child.href.endsWith(hash);
                  return (
                    <li key={child.href}>
                      <Link
                        href={child.href}
                        aria-current={childCurrent ? "location" : undefined}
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
  return <NavLinks active={activeHref(usePathname())} hash={useHash()} badges={badges} />;
}
