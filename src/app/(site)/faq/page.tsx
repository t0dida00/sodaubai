import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/layout/landing-header";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { Badge, Band, BandLead, BandTitle, LandingLink, LandingPage, Question } from "@/components/landing";
import { FAQ } from "@/lib/landing-content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: `Câu hỏi thường gặp · ${SITE.name}`,
  description: `Những câu hỏi hay gặp khi tra cứu cá nhân, tổ chức trên ${SITE.name}: chi phí, nguồn bài viết, việc xác minh, đề xuất vụ việc và yêu cầu gỡ bài.`,
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <LandingPage>
      <LandingHeader />
      <main>
        <Band id="intro" tone="plain">
          <Badge tone="accent">Hỏi đáp</Badge>
          <h1 className="mt-3 max-w-[18ch] text-[32px] font-bold leading-tight text-bark sm:text-[46px]">
            Giải đáp thắc mắc,
            <br />
            <span className="text-accent">rõ ràng &amp; dễ hiểu.</span>
          </h1>
          <BandLead className="mt-5 max-w-[58ch]">
            Những câu hỏi hay gặp nhất khi dùng {SITE.name}. Nếu câu bạn cần không có ở đây, phần{" "}
            <Link href="/gioi-thieu" className="font-medium text-flame-ink underline-offset-2 hover:underline">
              Giới thiệu
            </Link>{" "}
            và{" "}
            <Link href="/huong-dan" className="font-medium text-flame-ink underline-offset-2 hover:underline">
              Hướng dẫn
            </Link>{" "}
            nói kỹ hơn.
          </BandLead>
        </Band>

        <Band id="questions">
          <BandTitle id="questions">Câu hỏi thường gặp</BandTitle>
          <div className="mt-8 flex flex-col gap-3">
            {FAQ.map((item) => (
              <Question key={item.q} q={item.q}>
                {item.a}
              </Question>
            ))}
          </div>
        </Band>

        <Band id="more">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-tint-mint p-6">
              <h2 className="text-[15px] font-semibold text-bark">Còn thắc mắc khác?</h2>
              <p className="mt-2 text-sm leading-relaxed text-bark-soft">
                {SITE.contactEmail ? (
                  <>
                    Viết cho chúng tôi theo địa chỉ{" "}
                    <a
                      href={`mailto:${SITE.contactEmail}`}
                      className="font-medium text-flame-ink underline-offset-2 hover:underline"
                    >
                      {SITE.contactEmail}
                    </a>
                    .
                  </>
                ) : (
                  <>
                    Hiện chưa có email liên hệ công khai. Cách liên lạc sẽ được ghi trong{" "}
                    <Link href="/privacy" className="font-medium text-flame-ink underline-offset-2 hover:underline">
                      Chính sách quyền riêng tư
                    </Link>{" "}
                    khi có.
                  </>
                )}
              </p>
            </div>
            <div className="rounded-lg bg-tint-lilac p-6">
              <h2 className="text-[15px] font-semibold text-bark">Biết một vụ việc chưa có ở đây?</h2>
              <p className="mt-2 text-sm leading-relaxed text-bark-soft">
                Dán link bài viết vào ô đề xuất; người kiểm duyệt sẽ xem.
              </p>
              <p className="mt-4">
                <SuggestButton />
              </p>
            </div>
          </div>
        </Band>

        <Band id="cta">
          <BandTitle id="cta">Thử tra một cái tên xem sao.</BandTitle>
          {/* Stacked full width on a phone, where half a row breaks the words over two lines; side by side from sm */}
          <div className="mt-6 flex max-w-[52ch] flex-col gap-3 sm:flex-row">
            <LandingLink href="/" className="flex-1">Về trang tra cứu →</LandingLink>
            <LandingLink href="/chu-de" tone="accent" className="flex-1">
              Các kiểu vụ việc
            </LandingLink>
          </div>
        </Band>
      </main>
    </LandingPage>
  );
}
