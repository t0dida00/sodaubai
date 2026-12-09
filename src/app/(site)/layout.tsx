import type { ReactNode } from "react";
import { SiteFooter } from "@/components/layout/site-footer";

/**
 * Public pages: the warm palette (`landing`, see globals.css) and the footer with the disclaimer and legal links.
 * The admin area has its own shell and keeps the plain white theme.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="landing flex min-h-svh flex-col bg-canvas">
      {children}
      <SiteFooter />
    </div>
  );
}
