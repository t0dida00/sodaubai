import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { AdminPage } from "@/features/admin/components/admin-page";
import { AdminPostListContent, PostListSkeleton } from "@/features/admin/components/post-list";

/** Posts by review state. The shell is static; the list (per editor, per request) streams in. */
export default function AdminPostsPage({ searchParams }: PageProps<"/admin/posts">) {
  return (
    <AdminPage
      title="Posts"
      actions={
        <Link href="/admin/posts/new" className={buttonClass("primary")}>
          <PlusIcon size={16} weight="bold" aria-hidden /> New manual post
        </Link>
      }
    >
      <Suspense fallback={<PostListSkeleton />}>
        <AdminPostListContent searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}
