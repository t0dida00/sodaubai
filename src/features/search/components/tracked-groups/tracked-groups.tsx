"use client";

import type { TrackedGroup } from "@/types/post";
import { GroupLogo } from "@/components/ui/group-logo";

/**
 * Continuously scrolling strip of tracked groups; clicking opens the group's original page in a new tab. The list is duplicated for a seamless loop; the copy is `inert`
 * so screen readers and the Tab key go through it only once. Pauses on hover or focus. When the user enables
 * "reduce motion", it becomes a manually scrolled row with no copy.
 */
export function TrackedGroups({ groups }: { groups: TrackedGroup[] }) {
  if (!groups.length) return null;

  const list = (clone: boolean) => (
    <ul
      className={`flex shrink-0 gap-2 pr-2 ${clone ? "marquee-clone" : ""}`}
      aria-hidden={clone || undefined}
      inert={clone}
      aria-label={clone ? undefined : "Các group đang theo dõi"}
    >
      {groups.map((g) => {
        const content = (
          <>
            <GroupLogo
              group={g}
              size={56}
              className="ring-2 ring-transparent ring-offset-2 ring-offset-page transition group-hover:ring-brand"
            />
            <span className="line-clamp-2 text-[13px] font-medium leading-tight text-ink">
              {g.name}
              {g.url && <span className="sr-only">, mở trang group trong tab mới</span>}
            </span>
          </>
        );
        const itemClass = "group flex w-24 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center";
        return (
          <li key={g.id}>
            {/* A group without a link (url "") is shown but not clickable */}
            {g.url ? (
              <a
                href={g.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${itemClass} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
              >
                {content}
              </a>
            ) : (
              <div className={itemClass}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section aria-labelledby="tracked-groups" className="mt-10 w-full">
      <h2 id="tracked-groups" className="text-sm font-medium text-ink">
        Đang theo dõi {groups.length} group
      </h2>
      <div className="marquee mt-1">
        <div className="marquee-track flex w-max">
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  );
}
