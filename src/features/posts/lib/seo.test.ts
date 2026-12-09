// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getPost } from "@/server/mock/query";
import type { PostDetail } from "@/types/post";
import { jsonLdString, postDescription, postJsonLd, postMetadata } from "./seo";

const p1 = getPost("p1")!;

describe("postMetadata", () => {
  it("tiêu đề, mô tả, canonical và Open Graph riêng của bài", () => {
    const m = postMetadata(p1);
    expect(m.title).toBe(`${p1.summary} · Sổ Đầu Bài`);
    expect(m.description).toBe(postDescription(p1));
    expect(m.description).toMatch(/^Quận 7, TP\.HCM: Mọi người cẩn thận với Shop mẫu A nhé\. /);
    expect(m.alternates?.canonical).toBe("/posts/p1");
    expect(m.openGraph).toMatchObject({
      type: "article",
      url: "/posts/p1",
      title: p1.summary,
      locale: "vi_VN",
      publishedTime: p1.postedAt,
      modifiedTime: p1.archive.lastUpdatedAt,
      tags: ["Lừa đảo", "Mua bán online"],
      images: [{ url: "/mock/image-1.svg", width: 1200, height: 800, alt: p1.summary }],
    });
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("bài không có ảnh: không có ảnh Open Graph, thẻ Twitter dạng thường", () => {
    const m = postMetadata(getPost("p8")!);
    expect(m.openGraph).not.toHaveProperty("images");
    expect(m.twitter).toMatchObject({ card: "summary" });
  });

  it("bài có video: dùng ảnh bìa của video", () => {
    const m = postMetadata(getPost("p2")!);
    expect(m.openGraph).toMatchObject({ images: [{ url: "/mock/video-1-poster.svg" }] });
  });

  it("mô tả dài được cắt gọn trong 155 ký tự", () => {
    const long = { ...p1, content: "a".repeat(400) } as PostDetail;
    const d = postDescription(long);
    expect(d.length).toBe(155);
    expect(d.endsWith("…")).toBe(true);
  });
});

describe("postJsonLd", () => {
  it("DiscussionForumPosting đủ trường chính, không rõ tác giả thì ghi group, có link báo chí xác minh", () => {
    const [posting] = postJsonLd(p1) as Record<string, unknown>[];
    expect(posting).toMatchObject({
      "@context": "https://schema.org",
      "@type": "DiscussionForumPosting",
      url: "http://localhost:3000/posts/p1",
      headline: p1.summary,
      text: p1.content,
      datePublished: p1.postedAt,
      dateModified: p1.archive.lastUpdatedAt,
      author: { "@type": "Organization", name: p1.source.group },
      contentLocation: { "@type": "Place", name: "Quận 7, TP.HCM" },
      about: { "@type": "Thing", name: "Shop mẫu A" },
      image: "http://localhost:3000/mock/image-1.svg",
      citation: p1.verifiedLinks.map((l) => l.url),
    });
    // Reactions, comments and shares are not stored
    expect(posting).not.toHaveProperty("interactionStatistic");
  });

  it("names the poster as the author when the crawler read one", () => {
    const [posting] = postJsonLd({ ...p1, author: "Trang mẫu B" }) as Record<string, unknown>[];
    expect(posting.author).toEqual({ "@type": "Person", name: "Trang mẫu B" });
  });

  it("breadcrumb: Trang chủ › chủ đề › bài", () => {
    const [, crumbs] = postJsonLd(p1) as { itemListElement: { name: string; item: string; position: number }[] }[];
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Sổ Đầu Bài", item: "http://localhost:3000/" },
      {
        "@type": "ListItem",
        position: 2,
        name: "Lừa đảo",
        item: "http://localhost:3000/search?category=lua-dao&range=all",
      },
      { "@type": "ListItem", position: 3, name: p1.summary, item: "http://localhost:3000/posts/p1" },
    ]);
  });

  it("chưa có link xác minh thì không có citation", () => {
    const [posting] = postJsonLd(getPost("p5")!) as Record<string, unknown>[];
    expect(posting).not.toHaveProperty("citation");
  });
});

it("jsonLdString chặn nội dung bài đóng thẻ <script> (XSS)", () => {
  const s = jsonLdString({ text: "</script><script>alert(1)</script>" });
  expect(s).not.toContain("<");
  expect(JSON.parse(s).text).toBe("</script><script>alert(1)</script>");
});
