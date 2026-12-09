import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import { SearchBox } from "@/features/search/components/search-box";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { TopBar } from "@/components/layout/top-bar";

/** Shared layout for the Terms and Privacy pages: title, last-updated date, and readable prose content. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <>
      <TopBar search={<SearchBox />} actions={<SuggestButton />} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-8">
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-1.5 py-1 pr-2 text-sm font-medium text-muted hover:text-ink hover:underline"
        >
          <ArrowLeftIcon size={14} weight="bold" /> Về trang tra cứu
        </Link>

        {/* Long text: a narrow, readable column with no frame */}
        <article className="mt-5 max-w-[720px]">
          <div>
            <h1 className="font-serif text-[26px] font-bold leading-tight text-ink sm:text-[32px]">{title}</h1>
            <p className="mt-2 text-[13px] text-muted">Cập nhật lần cuối: {SITE.legalUpdatedAt}</p>
            <p className="mt-5 text-[15px] leading-relaxed text-ink">{intro}</p>
            <div className="mt-2">{children}</div>
          </div>
        </article>
      </main>
    </>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="border-t border-line pt-4 text-lg font-bold text-ink">{title}</h2>
      <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-ink [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export function ContactEmail() {
  if (!SITE.contactEmail) return <span className="text-muted">(chưa có email liên hệ)</span>;
  return (
    <a href={`mailto:${SITE.contactEmail}`} className="font-medium text-brand underline underline-offset-2">
      {SITE.contactEmail}
    </a>
  );
}
