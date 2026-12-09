import { WarningCircleIcon, ArrowClockwiseIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { State } from "@/components/ui/state";

/** Width and padding of every admin page, inside the shell. */
export const PAGE_CLASS = "mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-8";

/** An admin page: title, optional one-line description and actions on the right (e.g. "Add channel"), then content. */
export function AdminPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={PAGE_CLASS}>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-6">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight text-ink">{title}</h1>
          {description && <p className="mt-1 max-w-[70ch] text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

/** A page's data could not be loaded: the backend's message and a link that reloads the page. */
export function LoadError({ title, message, retryHref }: { title: string; message: string; retryHref: string }) {
  return (
    <State
      icon={<WarningCircleIcon size={28} className="text-danger" />}
      title={title}
      text={message}
      action={
        <Link
          href={retryHref}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark hover:underline"
        >
          <ArrowClockwiseIcon size={14} aria-hidden /> Try again
        </Link>
      }
    />
  );
}

/** Gray placeholder rows while a page's data streams in. */
export function RowsSkeleton({ rows = 5, label }: { rows?: number; label: string }) {
  return (
    <div aria-busy aria-label={label} className="mt-6">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line py-4">
          <div className="h-4 w-1/3 rounded bg-surface" />
          <div className="h-3.5 w-1/4 rounded bg-surface" />
          <div className="ml-auto h-3.5 w-16 rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}
