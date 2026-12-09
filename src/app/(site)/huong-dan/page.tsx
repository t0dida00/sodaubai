import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/layout/landing-header";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { Badge, Band, BandLead, BandTitle, LandingLink, LandingPage, NumberedRow, PointCard, StepCard } from "@/components/landing";
import { VISITOR_STEPS } from "@/lib/landing-content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: `Hướng dẫn sử dụng · ${SITE.name}`,
  description: `Cách tra cứu trên ${SITE.name}: gõ từ khóa, lọc theo chủ đề và thời gian, đọc kết quả, đề xuất vụ việc và yêu cầu gỡ bài.`,
  alternates: { canonical: "/huong-dan" },
};

/** How the search box reads what you type. The same rules as `lib/text.ts`, said in plain Vietnamese. */
const SEARCH_RULES = [
  {
    title: "Gõ không dấu vẫn tìm được",
    text: "Gõ “quan an” thì tìm ra cả “Quán Ăn”. Nhưng nếu bạn gõ có dấu thì phải đúng dấu đó: “quán” không ra “Quận”.",
    badge: "Dấu tiếng Việt",
  },
  {
    title: "Nhiều từ: bài nào có đủ mới hiện",
    text: "Gõ “spa quận 7” thì chỉ những bài có cả ba từ mới hiện ra. Bài chứa nguyên cụm liền nhau được xếp lên trước.",
    badge: "Nhiều từ khóa",
  },
  {
    title: "Tìm được cả nơi chốn và tên group",
    text: "Từ khóa được so với tóm tắt, địa điểm, tên đối tượng, tag và tên group — không chỉ riêng tiêu đề.",
    badge: "Phạm vi tìm",
  },
  {
    title: "Mặc định là 7 ngày qua",
    text: "Nếu không thấy gì, đổi khoảng thời gian sang “Tất cả”. Bài cũ vẫn còn, chỉ là nằm ngoài khoảng đang chọn.",
    badge: "Khoảng thời gian",
  },
];

export default function GuidePage() {
  return (
    <LandingPage>
      <LandingHeader />
      <main>
        <Band id="intro" tone="plain">
          <Badge>Hướng dẫn sử dụng</Badge>
          <h1 className="mt-3 max-w-[18ch] text-[32px] font-bold leading-tight text-bark sm:text-[46px]">
            Tra cứu thế nào
            <br />
            <span className="text-flame">cho ra kết quả.</span>
          </h1>
          <BandLead className="mt-5 max-w-[58ch]">
            Không cần tài khoản, không mất phí, không giới hạn số lần tìm. Trang này nói kỹ hơn về cách gõ từ khóa, cách
            lọc, cách đọc kết quả, và hai việc bạn có thể làm: đề xuất một vụ việc hoặc yêu cầu gỡ một bài.
          </BandLead>
        </Band>

        <Band id="steps">
          <div className="max-w-[46ch]">
            <Badge>Ba bước</Badge>
            <BandTitle id="steps" highlight="là xem được ngay.">
              Gõ, lọc, đọc —
            </BandTitle>
          </div>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {VISITOR_STEPS.map((s, i) => (
              <StepCard key={s.title} step={i + 1} title={s.title} chips={[...s.chips]}>
                {s.text}
              </StepCard>
            ))}
          </ol>
        </Band>

        <Band id="rules">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
            <div>
              <Badge tone="accent">Mẹo gõ từ khóa</Badge>
              <BandTitle id="rules" highlight="hiểu thế nào." tone="accent">
                Ô tìm kiếm
              </BandTitle>
              <BandLead className="mt-4">
                Biết vài quy tắc này thì tìm nhanh hơn nhiều, nhất là khi tên có dấu hoặc bạn nhớ không chính xác.
              </BandLead>
            </div>
            <ul className="flex flex-col gap-3">
              {SEARCH_RULES.map((r, i) => (
                <NumberedRow key={r.title} n={i + 1} title={r.title} badge={r.badge}>
                  {r.text}
                </NumberedRow>
              ))}
            </ul>
          </div>
        </Band>

        <Band id="reading">
          <div className="max-w-[50ch]">
            <Badge>Đọc kết quả</Badge>
            <BandTitle id="reading" highlight="và cái gì không.">
              Một bài nói lên điều gì,
            </BandTitle>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            <PointCard title="Luôn mở link bài gốc" index={0} heading="h2">
              Mỗi bài đều có link về bài đăng ban đầu. Ở đó thường có bình luận, phản hồi của bên bị nêu tên và những
              tình tiết xuất hiện sau — những thứ không nằm trong bài đã lưu.
            </PointCard>
            <PointCard title="Xem mục &ldquo;Nguồn tham khảo&rdquo;" index={1} heading="h2">
              Nếu vụ việc đã được báo chí đưa tin, các link báo sẽ nằm ở đây. Không có link không có nghĩa là chuyện sai
              — chỉ là chưa có báo nào viết.
            </PointCard>
            <PointCard title="Không tìm thấy không nói lên điều gì" index={2} heading="h2">
              Chỉ có nghĩa là chưa ai kể lại trong các group chúng tôi theo dõi. Đó không phải một lời bảo đảm về bất
              kỳ ai.
            </PointCard>
            <PointCard title="Có bài không có nghĩa là người đó sai" index={3} heading="h2">
              Bài do người dùng mạng xã hội viết, chúng tôi không xác minh. Hãy đọc như một lời kể cần kiểm chứng thêm,
              và xem cả thời điểm xảy ra lẫn phản hồi của bên bị nêu tên.
            </PointCard>
          </ul>
        </Band>

        <Band id="actions">
          <div className="max-w-[50ch]">
            <Badge>Hai việc bạn có thể làm</Badge>
            <BandTitle id="actions" highlight="hoặc xin gỡ một bài.">
              Gửi thêm một vụ việc,
            </BandTitle>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-tint-mint p-6">
              <h2 className="text-[15px] font-semibold text-bark">Đề xuất vụ việc</h2>
              <p className="mt-2 text-sm leading-relaxed text-bark-soft">
                Bấm nút &ldquo;Đề xuất vụ việc&rdquo; ở đầu trang, dán link bài viết và ghi chú nếu muốn. Tên và email
                là tùy chọn. Người kiểm duyệt sẽ mở link đó xem; chúng tôi không tự động đăng.
              </p>
              <p className="mt-4">
                <SuggestButton />
              </p>
            </div>
            <div className="rounded-lg bg-tint-rose p-6">
              <h2 className="text-[15px] font-semibold text-bark">Yêu cầu gỡ bài</h2>
              <p className="mt-2 text-sm leading-relaxed text-bark-soft">
                Nếu một bài nói về bạn, mở bài đó và bấm &ldquo;Yêu cầu gỡ bài&rdquo;. Cho biết bạn liên quan thế nào và
                lý do; mỗi yêu cầu được một người xem riêng.
              </p>
              <p className="mt-4 text-sm text-bark-soft">
                Cách chúng tôi xử lý nằm trong{" "}
                <Link href="/privacy" className="font-medium text-flame-ink underline-offset-2 hover:underline">
                  Chính sách quyền riêng tư
                </Link>
                .
              </p>
            </div>
          </div>
        </Band>

        <Band id="cta">
          <BandTitle id="cta">Sẵn sàng tra thử chưa?</BandTitle>
          {/* Stacked full width on a phone, where half a row breaks the words over two lines; side by side from sm */}
          <div className="mt-6 flex max-w-[52ch] flex-col gap-3 sm:flex-row">
            <LandingLink href="/" className="flex-1">Về trang tra cứu →</LandingLink>
            <LandingLink href="/faq" tone="accent" className="flex-1">
              Câu hỏi thường gặp
            </LandingLink>
          </div>
        </Band>
      </main>
    </LandingPage>
  );
}
