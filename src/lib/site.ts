/** General site info. */
export const SITE = {
  name: "Sổ Đầu Bài",
  /** Name without diacritics (domain, JSON-LD alternateName, metadata keywords). */
  alternateName: "Sodaubai",
  /** Site base URL, used for canonical, Open Graph, sitemap. Set NEXT_PUBLIC_SITE_URL when deploying. */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  description:
    "Tra xem một cá nhân, shop, page hay tổ chức đã từng có drama được kể lại công khai trên mạng xã hội hay chưa.",
  /** Contact address shown on the legal pages (env NEXT_PUBLIC_CONTACT_EMAIL); "" while not set, which the pages say. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "",
  legalUpdatedAt: "09/12/2026",
} as const;

export const LEGAL_LINKS = [
  { href: "/terms", label: "Điều khoản sử dụng" },
  { href: "/privacy", label: "Chính sách quyền riêng tư" },
] as const;
