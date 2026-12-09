import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

/** Total page count for `matched` items (at least 1). */
export const pageCount = (data: { matched: number; pageSize: number }) =>
  Math.max(1, Math.ceil(data.matched / data.pageSize));

/** Pages to show: always the first, the last and the two around the current page; gaps are "…". */
export function pageItems(current: number, count: number): (number | "gap")[] {
  const keep = new Set([1, count, current - 1, current, current + 1]);
  const items: (number | "gap")[] = [];
  for (let n = 1; n <= count; n++) {
    if (keep.has(n)) items.push(n);
    else if (items[items.length - 1] !== "gap") items.push("gap");
  }
  return items;
}

interface PaginationProps {
  /** URL of page n, keeping the rest of the page's state (filters, tab…). */
  href: (n: number) => string;
  page: number;
  count: number;
  /** 1-based positions of the first and last posts shown, for the "Đang xem 11–20" label. */
  from: number;
  to: number;
  /** Language of the labels: Vietnamese on the public site (default), English in the admin. */
  lang?: "vi" | "en";
}

const LABELS = {
  vi: {
    nav: "Phân trang",
    prev: "Trang trước",
    next: "Trang sau",
    page: (n: number) => `Trang ${n}`,
    current: (n: number) => `Trang ${n}, đang xem`,
    showing: (from: number, to: number, page: number, count: number) => `Đang xem ${from}–${to}, trang ${page}/${count}.`,
  },
  en: {
    nav: "Pagination",
    prev: "Previous page",
    next: "Next page",
    page: (n: number) => `Page ${n}`,
    current: (n: number) => `Page ${n}, current`,
    showing: (from: number, to: number, page: number, count: number) => `Showing ${from}–${to}, page ${page} of ${count}.`,
  },
};

/** Pagination bar with the "Đang xem…" line on the right; hidden when there is only 1 page. */
export function Pagination({ href, page, count, from, to, lang = "vi" }: PaginationProps) {
  if (count <= 1) return null;
  const t = LABELS[lang];
  const box =
    "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-full px-2.5 text-[13px] font-medium tabular-nums";
  const link = `${box} border border-line-strong bg-white text-ink hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`;

  return (
    <nav aria-label={t.nav} className="mt-8 flex flex-wrap items-center gap-1.5 border-t border-line pt-4">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className={link}>
          <CaretLeftIcon size={12} weight="bold" />
          <span className="sr-only">{t.prev}</span>
        </Link>
      ) : (
        <span aria-disabled className={`${box} border border-line text-faint`}>
          <CaretLeftIcon size={12} weight="bold" />
          <span className="sr-only">{t.prev}</span>
        </span>
      )}
      <ul className="flex flex-wrap items-center gap-1">
        {pageItems(page, count).map((n, i) =>
          n === "gap" ? (
            <li key={`gap${i}`} aria-hidden className="px-1 text-muted">
              …
            </li>
          ) : (
            <li key={n}>
              {n === page ? (
                <span aria-current="page" aria-label={t.current(n)} className={`${box} bg-ink text-white`}>
                  {n}
                </span>
              ) : (
                <Link href={href(n)} aria-label={t.page(n)} className={link}>
                  {n}
                </Link>
              )}
            </li>
          ),
        )}
      </ul>
      {page < count ? (
        <Link href={href(page + 1)} rel="next" className={link}>
          <span className="sr-only">{t.next}</span>
          <CaretRightIcon size={12} weight="bold" />
        </Link>
      ) : (
        <span aria-disabled className={`${box} border border-line text-faint`}>
          <span className="sr-only">{t.next}</span>
          <CaretRightIcon size={12} weight="bold" />
        </span>
      )}
      <p className="basis-full text-[13px] text-muted sm:ml-auto sm:basis-auto">
        {t.showing(from, to, page, count)}
      </p>
    </nav>
  );
}
