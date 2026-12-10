"use client";

import type { CSSProperties } from "react";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import Link from "next/link";
import { useMeta } from "@/hooks/use-meta";
import { formatCount, formatDate, formatTime } from "@/lib/format";
import { searchHref } from "@/lib/search-params";
import { SearchBox } from "@/features/search/components/search-box";
import { LandingHeader } from "@/components/layout/landing-header";
import { CATEGORY_LABEL } from "@/lib/constants";
import type { MetaResponse, TopicCount } from "@/types/post";
import { TrackedGroups } from "@/features/search/components/tracked-groups";
import {
  Badge,
  Band,
  BandLead,
  BandTitle,
  LandingLink,
  LandingPage,
  NumberedRow,
  PointCard,
  Question,
  StepCard,
} from "@/components/landing";
import { FAQ, LIMITS, PIPELINE_LAYERS, SCAM_KINDS, TINT_CLASS, VISITOR_STEPS, kindLabel } from "@/lib/landing-content";
import { KnowledgeGraph } from "@/features/search/components/knowledge-graph";

/** Questions shown on the home page; the rest live on /faq. */
const HOME_QUESTIONS = 5;

/**
 * Home page as a landing page: a hero with the search box on a tinted sheet, then white cards on a cream canvas
 * explaining what the site is, the kinds of case people look up, how a post gets here, its limits and the common
 * questions. Only the hero's keywords, tags, groups and counts come from /api/meta; the rest is fixed text.
 */
export function HomeHero() {
  const { data } = useMeta();

  return (
    <LandingPage>
      <LandingHeader />
      <main>
        <Hero data={data} />
        <Stats data={data} />
        <ScamKinds />
        <HowItWorks />
        <Limits />
        <Faq />
      </main>
    </LandingPage>
  );
}

/** The tinted top sheet: brand, headline, search box and the chips from the published posts. */
function Hero({ data }: { data?: MetaResponse }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="rounded-b-[2rem] bg-linear-to-b from-sand to-canvas px-4 pt-10 pb-12 sm:px-16 sm:pt-16 sm:pb-16"
    >
      {/* Two columns from lg: the search on the left, the graph of what the site holds on the right */}
      <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
        {/* Each line rises a moment after the one above it. min-w-0: a grid item will not shrink below its content
            without it, and the search box inside has a wide minimum (icon + button), which would widen the page. */}
        <div className="min-w-0">
        <h1
          id="hero-title"
          className="landing-rise max-w-[14ch] text-[34px] font-bold leading-[1.1] text-bark sm:text-[52px]"
        >
          Đã từng
          <br />
          <span className="text-flame">có drama chưa?</span>
        </h1>
        <p
          className="landing-rise mt-4 max-w-[48ch] text-[15px] leading-relaxed text-bark-soft sm:text-base"
          style={{ "--delay": "0.08s" } as CSSProperties}
        >
          Gõ tên một người, một shop, một quán, một page hay một tổ chức để xem đã có ai kể chuyện gì về họ trên mạng
          xã hội chưa. Chúng tôi lưu lại bài gốc, không kết luận đúng sai.
        </p>

        <div className="landing-rise mt-7 max-w-[680px]" style={{ "--delay": "0.16s" } as CSSProperties}>
          <SearchBox size="hero" />
        </div>
        {/*
          The button cannot break its words, so on a narrow screen it wraps onto its own line and takes the full
          width instead of pushing the page sideways.
        */}
        <div
          className="landing-rise mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm text-bark-soft"
          style={{ "--delay": "0.22s" } as CSSProperties}
        >
          <span>Biết một vụ việc chưa có ở đây?</span>
          <SuggestButton className="max-sm:w-full max-sm:justify-center" />
        </div>

        {/* Keywords and tags come from the published posts: neither shows while there are no posts */}
        {data && data.keywords.length > 0 && (
          <section aria-labelledby="keywords" className="mt-8">
            <h2 id="keywords" className="text-sm font-medium text-bark">
              Đang hot
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {data.keywords.map((t) => (
                <li key={t}>
                  <Link
                    href={searchHref({ q: t, range: "all" })}
                    onClick={() => countClick(t)}
                    className="inline-flex h-9 items-center rounded-2xl bg-card px-3.5 text-sm font-medium text-bark shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-sand"
                  >
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data && <HotTags topics={data.topics} />}
        </div>

        {/*
          Decoration, always drawn: how busy it looks follows the data, and an empty site falls back to a default
          shape rather than leaving the hero half empty. Hidden below lg, where the column would be too narrow.
        */}
        <div className="landing-grow hidden lg:block">
          <KnowledgeGraph data={data} />
        </div>
      </div>
    </section>
  );
}

/**
 * The counts the site can show without new backend data, with the strip of groups being followed. While nothing has
 * been published it becomes an empty state instead: a card saying so and inviting a suggestion, rather than a lone
 * date line floating in an empty band.
 */
function Stats({ data }: { data?: MetaResponse }) {
  if (!data) return null;
  const figures = [
    { value: data.groupsFollowed, label: "Group đang theo dõi" },
    { value: data.topics.length, label: "Chủ đề đang có bài" },
    { value: data.keywords.length, label: "Từ khóa đang hot" },
  ].filter((f) => f.value > 0);

  // Nothing published yet: no counts, no groups, no graph. Say so once, in a card, and offer the one useful action.
  if (figures.length === 0 && data.groups.length === 0) {
    return (
      <Band id="stats">
        {/* Left-aligned like every other band: a centred card read as a different kind of section */}
        <div className="max-w-[52ch]">
          <Badge>Trang đang khởi động</Badge>
          <BandTitle id="stats" highlight="nhưng sắp có.">
            Chưa có bài viết nào,
          </BandTitle>
          <BandLead className="mt-4">
            Hệ thống đang theo dõi các group và sẽ đăng bài ngay khi có vụ việc được kiểm duyệt. Nếu bạn biết một
            chuyện đáng lưu lại, gửi link cho chúng tôi.
          </BandLead>
          <p role="status" className="mt-6">
            <SuggestButton />
          </p>
          {data.lastUpdated && (
            <p className="mt-6 text-[13px] text-bark-soft">
              Cập nhật lúc {formatTime(data.lastUpdated)} ngày {formatDate(data.lastUpdated)}.
            </p>
          )}
        </div>
      </Band>
    );
  }

  return (
    <Band id="stats" tone="plain">
      {figures.length > 0 && (
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:gap-14">
          <p className="text-[22px] font-bold leading-tight text-bark">
            Tra trước,
            <br />
            tin sau
          </p>
          <dl className="flex flex-wrap gap-x-12 gap-y-6">
            {figures.map((f) => (
              <div key={f.label}>
                <dd className="text-[34px] font-bold leading-none text-bark sm:text-[44px]">{formatCount(f.value)}</dd>
                <dt className="mt-2 text-sm text-bark-soft">{f.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      )}

      {data.groups.length > 0 && (
        <div className={figures.length > 0 ? "mt-10" : ""}>
          <TrackedGroups groups={data.groups} />
        </div>
      )}
      {data.lastUpdated && (
        <p className="mt-2 text-[13px] text-bark-soft">
          Cập nhật lúc {formatTime(data.lastUpdated)} ngày {formatDate(data.lastUpdated)}.
        </p>
      )}
    </Band>
  );
}

/** The kinds of case people look up, as tinted cards opening the search on that topic. */
function ScamKinds() {
  return (
    <Band id="kinds">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge>Các kiểu vụ việc</Badge>
          <BandTitle id="kinds" highlight="hay được nhắc tới.">
            Bốn nhóm đối tượng
          </BandTitle>
        </div>
        <BandLead className="sm:max-w-[42ch]">
          Bấm vào từng thẻ để mở trang tra cứu theo chủ đề đó. Câu trích là ví dụ minh họa, không phải bài viết thật.
        </BandLead>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {SCAM_KINDS.map((k) => (
          <li key={k.category}>
            <Link
              href={searchHref({ category: k.category, range: "all" })}
              className={`flex h-full flex-col rounded-lg p-6 transition hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] ${TINT_CLASS[k.tint]}`}
            >
              <p className="text-[13px] text-bark-soft">{k.lead}</p>
              <h3 className="mt-2 inline-flex self-start rounded-full bg-bark px-3.5 py-1.5 text-[15px] font-semibold text-white">
                {k.heading}
              </h3>
              <p className="mt-4 rounded-lg bg-card/80 p-6 text-sm leading-relaxed text-bark">&ldquo;{k.quote}&rdquo;</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {k.signs.map((s) => (
                  <li key={s} className="rounded-full bg-card/70 px-2.5 py-1 text-[13px] text-bark-soft">
                    {s}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm font-medium text-flame-ink">Xem bài về {kindLabel(k.category)} →</p>
            </Link>
          </li>
        ))}
      </ul>
    </Band>
  );
}

/** The three steps a visitor takes, then the three things the site does to a post. */
function HowItWorks() {
  return (
    <>
      <Band id="steps">
        <div className="max-w-[46ch]">
          <Badge>Dùng thế nào</Badge>
          <BandTitle id="steps" highlight="ai cũng tra được.">
            3 bước, không cần tài khoản,
          </BandTitle>
          <BandLead className="mt-4">
            Không cài ứng dụng, không đăng ký, không mất phí. Gõ tên vào ô tìm ở đầu trang là xem được ngay.
          </BandLead>
          <p className="mt-5">
            <LandingLink href="/huong-dan">Xem hướng dẫn chi tiết →</LandingLink>
          </p>
        </div>

        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {VISITOR_STEPS.map((s, i) => (
            <StepCard key={s.title} step={i + 1} title={s.title} chips={[...s.chips]}>
              {s.text}
            </StepCard>
          ))}
        </ol>
      </Band>

      <Band id="pipeline">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
          <div>
            <Badge tone="accent">Bài viết đến đây thế nào</Badge>
            <BandTitle id="pipeline" highlight="rồi mới lên trang." tone="accent">
              AI sắp xếp, con người quyết định,
            </BandTitle>
            <BandLead className="mt-4">
              Chúng tôi không tự viết bài. Hệ thống đọc các nhóm công khai, gộp bài trùng và rút chủ đề; việc đăng hay
              từ chối vẫn do người kiểm duyệt quyết.
            </BandLead>
            <p className="mt-5">
              <LandingLink href="/gioi-thieu" tone="accent">
                Tìm hiểu thêm →
              </LandingLink>
            </p>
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
    </>
  );
}

/** What the site does not claim: the same four points as the terms, where a visitor reads them. */
function Limits() {
  return (
    <Band id="limits">
      <div className="max-w-[48ch]">
        <Badge>Cần biết trước khi đọc</Badge>
        <BandTitle id="limits" highlight="không phải kết luận.">
          Đây là lời kể một phía,
        </BandTitle>
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {LIMITS.map((l, i) => (
          <PointCard key={l.title} title={l.title} index={i}>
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
  );
}

/** The first few questions; the whole list lives on /faq. */
function Faq() {
  return (
    <Band id="faq">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-14">
        <div>
          <Badge tone="accent">Hỏi đáp nhanh</Badge>
          <BandTitle id="faq" highlight="rõ ràng & dễ hiểu." tone="accent">
            Giải đáp thắc mắc,
          </BandTitle>
          <BandLead className="mt-4">
            Những câu hỏi hay gặp nhất khi tra cứu, đề xuất vụ việc hoặc yêu cầu gỡ bài.
          </BandLead>
          <p className="mt-5">
            <LandingLink href="/faq" tone="accent">
              Xem tất cả câu hỏi →
            </LandingLink>
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {FAQ.slice(0, HOME_QUESTIONS).map((item) => (
            <Question key={item.q} q={item.q}>
              {item.a}
            </Question>
          ))}
        </div>
      </div>
    </Band>
  );
}

/** Most tags shown under "Tag nổi bật", the same number as the keywords of "Đang hot". */
const HOT_TAGS = 5;

/**
 * The tags of the published posts, the most used first (ties in the topic list's order), as "#tag" chips opening the
 * search on that topic. The number of posts only orders them; it is not shown. Nothing while there are none.
 */
function HotTags({ topics }: { topics: TopicCount[] }) {
  if (topics.length === 0) return null;
  const hot = [...topics].sort((a, b) => b.count - a.count).slice(0, HOT_TAGS);
  return (
    <section aria-labelledby="hot-tags" className="mt-6">
      <h2 id="hot-tags" className="text-sm font-medium text-bark">
        Tag nổi bật
      </h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {hot.map((t) => (
          <li key={t.value}>
            <Link
              href={searchHref({ category: t.value, range: "all" })}
              className="inline-flex h-8 items-center rounded-xl bg-card/70 px-3 text-[13px] text-bark transition hover:bg-sand"
            >
              #{CATEGORY_LABEL[t.value]}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Counts a click on a suggested keyword; keepalive lets it finish while the page navigates. Never shown when it fails. */
function countClick(keyword: string) {
  fetch("/api/keyword-click", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ keyword }),
    keepalive: true,
  }).catch(() => {});
}
