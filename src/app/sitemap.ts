import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { postPath } from "@/features/posts/lib/seo";
import { LEGAL_LINKS, SITE } from "@/lib/site";
import { getPost, listPostIds } from "@/server/posts";

const absolute = (path: string) => new URL(path, SITE.url).toString();

/**
 * sitemap.xml: home page, every post detail page, legal pages. Search results are excluded (noindex). Built per
 * request (connection()), not at build time, when there is no backend; the post data is cached for minutes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const posts = (await Promise.all((await listPostIds()).map(getPost))).filter((p) => p !== null);
  return [
    { url: absolute("/"), changeFrequency: "hourly", priority: 1 },
    ...posts.map((post) => ({
      url: absolute(postPath(post.id)),
      lastModified: post.archive.lastUpdatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...LEGAL_LINKS.map((l) => ({ url: absolute(l.href), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
