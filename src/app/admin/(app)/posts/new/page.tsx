import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { NewPostContent } from "@/features/admin/components/new-post-form";

/** Manual post: creates a draft that then goes through the normal review. `?url=` fills in the original link. */
export default function AdminNewPostPage({ searchParams }: PageProps<"/admin/posts/new">) {
  return (
    <>
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-5 sm:px-8">
        <Link
          href="/admin/posts"
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
        >
          <ArrowLeftIcon size={14} aria-hidden /> Posts
        </Link>
      </div>
      <AdminPage
        title="New manual post"
        description="Enter a post you found yourself. It is created as a draft and goes through review like a crawled post."
      >
        <Suspense fallback={<RowsSkeleton label="Loading the form" rows={4} />}>
          <NewPostContent searchParams={searchParams} />
        </Suspense>
      </AdminPage>
    </>
  );
}
