import Link from "next/link";
import { LEGAL_LINKS, SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-8">
        <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted">
          Chỉ tìm theo sự việc và tên shop, thương hiệu, page hoặc người của công chúng; không tra cứu cá nhân. Nội dung
          tổng hợp từ bài đăng công khai và chỉ là cáo buộc.
        </p>
        <div className="mt-3 flex flex-col gap-2 text-[13px] sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Thông tin pháp lý" className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-ink underline-offset-2 hover:underline">
                {l.label}
              </Link>
            ))}
            <a
              href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Yêu cầu gỡ hoặc đính chính bài")}`}
              className="text-ink underline-offset-2 hover:underline"
            >
              Yêu cầu gỡ bài
            </a>
          </nav>
          <p className="text-muted">© 2026 {SITE.name}</p>
        </div>
      </div>
    </footer>
  );
}
