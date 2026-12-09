import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";

/** Public pages: the footer with the disclaimer and legal links (the admin area has its own shell). */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <SiteFooter />
    </>
  );
}
