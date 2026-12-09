import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/**
 * robots.txt: allow crawling pages, block the API and the admin area; /search is still crawled to follow links (the page
 * itself is noindex).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] },
    sitemap: new URL("/sitemap.xml", SITE.url).toString(),
  };
}
