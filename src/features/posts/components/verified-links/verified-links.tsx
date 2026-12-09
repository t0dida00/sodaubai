import { NewspaperIcon } from "@phosphor-icons/react/dist/ssr";
import { formatDate } from "@/lib/format";
import type { VerifiedLink } from "@/types/post";
import { Section } from "@/components/ui/section";

/**
 * "Nguồn tham khảo" (references): reputable news articles that verified the incident. Always shown, even with no links,
 * so readers know whether the press has verified the incident. Links are stacked vertically, separated by thin rules.
 */
export function VerifiedLinks({ links }: { links: VerifiedLink[] }) {
  return (
    <Section title="Nguồn tham khảo" className="mt-12">
      {links.length === 0 ? (
        <p className="py-3 text-sm text-muted">Chưa có bài báo nào xác minh sự việc này.</p>
      ) : (
        <ul className="max-w-[820px] divide-y divide-line">
          {links.map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                // Editor-picked links from reputable sources: no nofollow
                rel="noopener noreferrer"
                className="group flex gap-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <NewspaperIcon size={18} aria-hidden className="mt-0.5 shrink-0 text-brand" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink group-hover:text-brand-dark group-hover:underline">
                    {l.title}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    {l.publisher}, {formatDate(l.publishedAt)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
