import { SignOutIcon } from "@phosphor-icons/react/dist/ssr";
import { Suspense, type ReactNode } from "react";
import { Brand } from "@/components/layout/brand";
import { Toaster } from "@/components/ui/toast";
import { adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import { logout } from "../../actions";
import { CrawlWatcher } from "../crawl-watcher";
import { OpenRequestCount } from "../request-list";
import { OpenTakedownCount } from "../takedown-list";
import { SidebarFrame } from "./sidebar-frame";
import { ActiveNavLinks, NavLinks } from "./sidebar-nav";

/**
 * Layout of every logged-in admin page: the sidebar (navigation, editor, logout) and the page. Everything that is per
 * request (the URL, the session, the draft, takedown and request counts) sits in its own <Suspense>, so the shell itself is static.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const badges = {
    "/admin/posts": (
      <Suspense fallback={null}>
        <DraftCount />
      </Suspense>
    ),
    "/admin/takedowns": (
      <Suspense fallback={null}>
        <OpenTakedownCount />
      </Suspense>
    ),
    "/admin/requests": (
      <Suspense fallback={null}>
        <OpenRequestCount />
      </Suspense>
    ),
  };
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <SidebarFrame brand={<Brand />}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-4">
          <Brand />
          <span className="whitespace-nowrap rounded bg-surface px-1.5 py-0.5 text-xs font-semibold text-muted max-lg:hidden">
            Admin
          </span>
        </div>
        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
          <Suspense fallback={<NavLinks active={null} badges={badges} />}>
            <ActiveNavLinks badges={badges} />
          </Suspense>
        </nav>
        <div className="shrink-0 border-t border-line p-3">
          <Suspense fallback={<div className="h-10" />}>
            <EditorMenu />
          </Suspense>
        </div>
      </SidebarFrame>
      <main className="min-w-0 flex-1">{children}</main>
      {/* Confirms every action that went through, in the bottom-right corner */}
      <Toaster />
      {/* Keeps a crawl's progress toast on screen on every page (reads the URL, hence the Suspense) */}
      <Suspense fallback={null}>
        <CrawlWatcher />
      </Suspense>
    </div>
  );
}

async function EditorMenu() {
  const { editor } = await getEditor();
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1 px-1">
        <p className="truncate text-sm font-semibold text-ink">{editor.name}</p>
        <p className="truncate text-xs text-muted">{editor.email}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
        >
          <SignOutIcon size={18} aria-hidden />
        </button>
      </form>
    </div>
  );
}

/** Drafts waiting for review, next to "Posts"; nothing when there are none or the count fails. */
async function DraftCount() {
  const { token } = await getEditor();
  const count = await adminApi
    .listPosts(token, "draft", 1)
    .then((list) => list.counts.draft)
    .catch(() => 0);
  if (!count) return null;
  return (
    <span className="min-w-6 rounded-full bg-warn-soft px-1.5 text-center text-xs font-semibold leading-5 tabular-nums text-warn">
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> posts pending review</span>
    </span>
  );
}
