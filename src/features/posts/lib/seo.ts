import type { Metadata } from "next";
import { CATEGORY_LABEL } from "@/lib/constants";
import { AI_ENABLED } from "@/lib/features";
import { searchHref } from "@/lib/search-params";
import { SITE } from "@/lib/site";
import type { PostDetail } from "@/types/post";

/** Search engines typically show about 155 characters of the description. */
const DESCRIPTION_MAX = 155;

export const postPath = (id: string) => `/posts/${id}`;
const absolute = (path: string) => new URL(path, SITE.url).toString();

function clip(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Short description: location + AI summary, or + the post's text (as crawled) while AI is disabled.
 */
export function postDescription(post: PostDetail) {
  const text = AI_ENABLED ? post.aiSummary.text : post.content.replace(/\s+/g, " ").trim();
  return clip(`${post.location}: ${text}`, DESCRIPTION_MAX);
}

/** Open Graph image: the first image, or the video's poster. */
function coverImage(post: PostDetail) {
  const m = post.media[0];
  if (!m) return null;
  return { url: m.type === "video" ? (m.poster ?? m.src) : m.src, width: m.width, height: m.height, alt: post.summary };
}

export function postMetadata(post: PostDetail): Metadata {
  const description = postDescription(post);
  const image = coverImage(post);
  return {
    title: `${post.summary} · ${SITE.name}`,
    description,
    alternates: { canonical: postPath(post.id) },
    keywords: post.tags,
    openGraph: {
      type: "article",
      url: postPath(post.id),
      title: post.summary,
      description,
      siteName: SITE.name,
      locale: "vi_VN",
      publishedTime: post.postedAt,
      modifiedTime: post.archive.lastUpdatedAt,
      tags: post.tags,
      ...(image && { images: [image] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: post.summary,
      description,
      ...(image && { images: [image.url] }),
    },
  };
}

/**
 * Structured data (schema.org): a group post is a `DiscussionForumPosting` — Google's type for user-generated
 * forum/social media content; plus a breadcrumb Trang chủ › topic › post.
 */
export function postJsonLd(post: PostDetail) {
  const url = absolute(postPath(post.id));
  const image = coverImage(post);
  const category = post.categories[0];
  const posting = {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    "@id": url,
    url,
    headline: post.summary,
    text: post.content,
    datePublished: post.postedAt,
    dateModified: post.archive.lastUpdatedAt,
    // The poster as named on the original; a post crawled without a name is credited to its group
    author: post.author
      ? { "@type": "Person", name: post.author }
      : { "@type": "Organization", name: post.source.group },
    keywords: post.tags.join(", "),
    contentLocation: { "@type": "Place", name: post.location },
    ...(post.subject && { about: { "@type": "Thing", name: post.subject.name } }),
    ...(image && { image: absolute(image.url) }),
    ...(post.source.url !== "#" && { isBasedOn: post.source.url }),
    // Reputable news articles that verified the incident
    ...(post.verifiedLinks.length > 0 && { citation: post.verifiedLinks.map((l) => l.url) }),
    // The site, with its name without diacritics as alternateName
    isPartOf: { "@type": "WebSite", name: SITE.name, alternateName: SITE.alternateName, url: absolute("/") },
  };

  const crumbs = [
    { name: SITE.name, url: absolute("/") },
    ...(category ? [{ name: CATEGORY_LABEL[category], url: absolute(searchHref({ category, range: "all" })) }] : []),
    { name: post.summary, url },
  ];
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
  };

  return [posting, breadcrumb];
}

/** JSON string safe to embed in <script>: replaces "<" so post content can't close the script tag (XSS). */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
