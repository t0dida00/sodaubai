import type { Metadata } from "next";
import { SITE } from "@/lib/site";

/** Admin area: never indexed (also disallowed in robots.txt). */
export const metadata: Metadata = {
  title: `Admin · ${SITE.name}`,
  robots: { index: false, follow: false },
};

/** The admin is in English (the public site, and the root <html>, are Vietnamese). */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div lang="en" className="contents">
      {children}
    </div>
  );
}
