import { Suspense } from "react";
import { PAGE_CLASS } from "@/features/admin/components/admin-page";
import { ReviewPageContent, ReviewSkeleton } from "@/features/admin/components/review-page";

/** Review screen of one post. The shell is static; the post (per editor, per request) streams in. */
export default function AdminPostPage({ params }: PageProps<"/admin/posts/[id]">) {
  return (
    <div className={PAGE_CLASS}>
      <Suspense fallback={<ReviewSkeleton />}>
        <ReviewPageContent params={params} />
      </Suspense>
    </div>
  );
}
