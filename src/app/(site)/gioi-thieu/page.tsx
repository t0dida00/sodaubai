import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/layout/landing-header";
import { Badge, Band, BandLead, BandTitle, LandingLink, LandingPage, NumberedRow, PointCard, StepCard } from "@/components/landing";
import { LIMITS, PIPELINE_LAYERS, PIPELINE_STEPS } from "@/lib/landing-content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: `Giới thiệu · ${SITE.name}`,
  description: `${SITE.name} là chỗ tra xem một cá nhân hay tổ chức đã từng có drama được kể lại công khai trên mạng xã hội hay chưa. Trang này nói dữ liệu từ đâu, ai kiểm duyệt và chúng tôi không làm gì.`,
  alternates: { canonical: "/gioi-thieu" },
};

export default function AboutPage() {
  return (
    <LandingPage>
      <LandingHeader />
      <main>
        <Band id="intro" tone="plain">
          <Badge>Giới thiệu</Badge>
          <h1 className="mt-3 max-w-[20ch] text-[32px] font-bold leading-tight text-bark sm:text-[46px]">
            Tra xem ai đó
            <br />
            <span className="text-flame">từng có drama chưa.</span>
          </h1>
          <BandLead className="mt-5 max-w-[62ch]">
            {SITE.name} gom những vụ việc đã được kể lại công khai trong các group mạng xã hội — về một người, một
            shop, một quán, một page hay một tổ chức — rồi để bạn tìm lại bằng một ô tìm kiếm. Chúng tôi không viết
            bài, không phán xử, không xác minh đúng sai; chỉ sắp xếp lại những gì người ta đã kể, kèm link về bài gốc
            để bạn tự đọc.
          </BandLead>
        </Band>

        <Band id="why">
          <div className="max-w-[54ch]">
            <Badge>Vì sao có trang này</Badge>
            <BandTitle id="why" highlight="rồi trôi mất trong group.">
              Chuyện đã có người kể,
            </BandTitle>
            <BandLead className="mt-4">
              Một vụ việc thường chỉ sống vài ngày trong group rồi chìm. Vài tháng sau, người muốn biết lại tìm không
              ra, vì không nhớ nó nằm ở group nào, ai đăng, đăng bằng từ khóa gì.
            </BandLead>
            <BandLead className="mt-3">
              Vậy nên chúng tôi gom lại một chỗ, gắn tên và chủ đề, giữ nguyên văn và luôn để link bài gốc. Bạn đọc
              rồi tự đánh giá; chúng tôi không kết luận thay bạn, và cũng không nói ai đáng tin hay không.
            </BandLead>
          </div>
        </Band>

        <Band id="pipeline">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
            <div>
              <Badge tone="accent">Cách làm việc</Badge>
              <BandTitle id="pipeline" highlight="con người quyết định." tone="accent">
                AI sắp xếp,
              </BandTitle>
              <BandLead className="mt-4">
                AI chỉ làm việc gom và phân loại. Việc một bài có được lên trang hay không luôn do con người kiểm
                duyệt quyết.
              </BandLead>
            </div>
            <ul className="flex flex-col gap-3">
              {PIPELINE_LAYERS.map((l, i) => (
                <NumberedRow key={l.title} n={i + 1} title={l.title} badge={l.badge}>
                  {l.text}
                </NumberedRow>
              ))}
            </ul>
          </div>
        </Band>

        <Band id="steps">
          <div className="max-w-[50ch]">
            <Badge>Vòng đời một bài viết</Badge>
            <BandTitle id="steps" highlight="đến lúc lên trang.">
              Từ lúc được đăng trong group,
            </BandTitle>
          </div>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((s, i) => (
              <StepCard key={s.title} step={i + 1} title={s.title} chips={[...s.chips]}>
                {s.text}
              </StepCard>
            ))}
          </ol>
        </Band>

        <Band id="limits">
          <div className="max-w-[48ch]">
            <Badge>Chúng tôi không làm gì</Badge>
            <BandTitle id="limits" highlight="và không phán xử.">
              Không xác minh,
            </BandTitle>
            <BandLead className="mt-4">
              Nói rõ ngay từ đầu để bạn đọc đúng tinh thần: đây là nơi lưu lại lời kể, không phải nơi kết luận ai đúng
              ai sai.
            </BandLead>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {LIMITS.map((l, i) => (
              <PointCard key={l.title} title={l.title} index={i} heading="h2">
                {l.text}
              </PointCard>
            ))}
          </ul>
          <p className="mt-6 text-sm text-bark-soft">
            Chi tiết trong{" "}
            <Link href="/terms" className="font-medium text-flame-ink underline-offset-2 hover:underline">
              Điều khoản sử dụng
            </Link>{" "}
            và{" "}
            <Link href="/privacy" className="font-medium text-flame-ink underline-offset-2 hover:underline">
              Chính sách quyền riêng tư
            </Link>
            .
          </p>
        </Band>

        <Band id="cta">
          <BandTitle id="cta">Thử tra một cái tên xem sao.</BandTitle>
          {/* Stacked full width on a phone, where half a row breaks the words over two lines; side by side from sm */}
          <div className="mt-6 flex max-w-[52ch] flex-col gap-3 sm:flex-row">
            <LandingLink href="/" className="flex-1">Về trang tra cứu →</LandingLink>
            <LandingLink href="/huong-dan" tone="accent" className="flex-1">
              Xem hướng dẫn
            </LandingLink>
          </div>
        </Band>
      </main>
    </LandingPage>
  );
}
