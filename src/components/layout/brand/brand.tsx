import Link from "next/link";
import { NotebookLogo } from "@/components/layout/notebook-logo";
import { SITE } from "@/lib/site";

/** Logo + product name, links to the home page. */
export function Brand({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link
      href="/"
      className="inline-flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
    >
      <NotebookLogo />
      {/* Truncates rather than pushing the row wider than a narrow screen; the logo beside it never shrinks */}
      <span
        className={`min-w-0 truncate font-bold tracking-tight text-ink ${size === "lg" ? "text-[40px] leading-none" : "text-lg"}`}
      >
        {SITE.name}
      </span>
    </Link>
  );
}
