import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/layout/landing-header";
import { Badge, Band, BandLead, BandTitle, LandingLink, LandingPage, PointCard } from "@/components/landing";
import { SCAM_KINDS, TINT_CLASS, kindLabel } from "@/lib/landing-content";
import { searchHref } from "@/lib/search-params";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: `Các kiểu vụ việc · ${SITE.name}`,
  description:
    "Những kiểu vụ việc người ta hay tra cứu: shop và người bán online, quán ăn và dịch vụ, chuyện hàng xóm, người có tiếng. Mỗi kiểu mở ra trang tra cứu theo chủ đề đó.",
  alternates: { canonical: "/chu-de" },
};

/** How to read what you find, whichever kind of case it is. */
const READING = [
  {
    title: "Một bài là một lời kể, không phải phán quyết",
    text: "Người đăng kể từ phía họ. Chuyện có thể đúng, có thể thiếu, có thể đã được giải quyết từ lâu. Đọc xong vẫn là bạn tự đánh giá.",
  },
  {
    title: "Tìm phản hồi của bên bị nêu tên",
    text: "Nhiều vụ việc có bài đính chính hoặc lời giải thích đăng sau. Mở link bài gốc và đọc cả phần bình luận trước khi kết luận.",
  },
  {
    title: "Xem chuyện xảy ra khi nào",
    text: "Một chuyện từ ba năm trước nói rất ít về hiện tại. Dùng bộ lọc thời gian để biết mình đang đọc chuyện mới hay chuyện cũ.",
  },
  {
    title: "Một bài lẻ khác với nhiều bài giống nhau",
    text: "Một lần tranh cãi có thể là hiểu lầm. Nhiều người kể cùng một kiểu chuyện qua thời gian thì đáng chú ý hơn.",
  },
  {
    title: "Tên trùng nhau là chuyện thường",
    text: "Nhiều shop, nhiều người trùng tên. Đối chiếu địa điểm, link trang và chi tiết trong bài để chắc đúng đối tượng mình đang tra.",
  },
  {
    title: "Biết chuyện mới thì gửi cho chúng tôi",
    text: "Dán link bài viết vào “Đề xuất vụ việc”. Người tra sau sẽ thấy, và đó là cách trang này dày lên.",
  },
];

export default function TopicsPage() {
  return (
    <LandingPage>
      <LandingHeader />
      <main>
        <Band id="intro" tone="plain">
          <Badge>Các kiểu vụ việc</Badge>
          <h1 className="mt-3 max-w-[20ch] text-[32px] font-bold leading-tight text-bark sm:text-[46px]">
            Người ta thường tra
            <br />
            <span className="text-flame">những chuyện gì?</span>
          </h1>
          <BandLead className="mt-5 max-w-[60ch]">
            Đây là các dạng vụ việc hay xuất hiện trong những group chúng tôi theo dõi. Mỗi thẻ mở ra trang tra cứu
            theo chủ đề đó. Câu trích trong thẻ là ví dụ minh họa do chúng tôi viết để mô tả dạng chuyện, không phải
            bài viết thật và không nhắm vào ai.
          </BandLead>
        </Band>

        <Band id="kinds">
          <BandTitle id="kinds" highlight="hay được nhắc tới.">
            Bốn nhóm đối tượng
          </BandTitle>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {SCAM_KINDS.map((k) => (
              <li key={k.category}>
                <div className={`flex h-full flex-col rounded-lg p-6 ${TINT_CLASS[k.tint]}`}>
                  <p className="text-[13px] text-bark-soft">{k.lead}</p>
                  <h2 className="mt-2 inline-flex self-start rounded-full bg-bark px-3.5 py-1.5 text-[15px] font-semibold text-white">
                    {k.heading}
                  </h2>
                  <p className="mt-4 rounded-lg bg-card/80 p-6 text-sm leading-relaxed text-bark">
                    &ldquo;{k.quote}&rdquo;
                  </p>
                  <h3 className="mt-4 text-[13px] font-semibold text-bark">Thường thấy</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {k.signs.map((s) => (
                      <li key={s} className="rounded-full bg-card/70 px-2.5 py-1 text-[13px] text-bark-soft">
                        {s}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5">
                    <Link
                      href={searchHref({ category: k.category, range: "all" })}
                      className="inline-flex h-10 items-center rounded-full bg-card px-4 text-sm font-semibold text-flame-ink transition hover:bg-card/70"
                    >
                      Xem bài về {kindLabel(k.category)} →
                    </Link>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Band>

        <Band id="reading">
          <div className="max-w-[52ch]">
            <Badge tone="accent">Đọc cho đúng</Badge>
            <BandTitle id="reading" highlight="trước khi kết luận điều gì." tone="accent">
              Vài điều nên nhớ
            </BandTitle>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {READING.map((r, i) => (
              <PointCard key={r.title} title={r.title} index={i} heading="h2">
                {r.text}
              </PointCard>
            ))}
          </ul>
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
