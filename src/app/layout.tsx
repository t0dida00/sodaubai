import type { Metadata } from "next";
import { Be_Vietnam_Pro, Noto_Serif } from "next/font/google";
import { SITE } from "@/lib/site";
import { Providers } from "./providers";
import "./globals.css";

const font = Be_Vietnam_Pro({
  variable: "--font-sans-vn",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

// Only used for the post title and lead paragraph on the detail page
const serif = Noto_Serif({
  variable: "--font-serif-vn",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  // Base for Next to build absolute URLs for canonical and Open Graph
  metadataBase: new URL(SITE.url),
  title: `Tra cứu drama · ${SITE.name}`,
  applicationName: SITE.name,
  // So searches for the name typed without diacritics find the site
  keywords: [SITE.name, SITE.alternateName],
  description: SITE.description,
  openGraph: { siteName: SITE.name, locale: "vi_VN", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${font.variable} ${serif.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-page font-sans text-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
