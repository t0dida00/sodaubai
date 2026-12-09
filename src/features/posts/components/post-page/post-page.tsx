import { notFound } from "next/navigation";
import { PostDetailView } from "@/features/posts/components/post-detail";
import { ViewBeacon } from "@/features/posts/components/view-beacon";
import { jsonLdString, postJsonLd } from "@/features/posts/lib/seo";
import { getPost, getRelatedPosts } from "@/server/posts";

/**
 * Post-specific content (Server Component). `params` is read here — inside page.tsx's <Suspense> — rather than at
 * the top of the page: this keeps the page shell (top bar, search box) independent of the URL, so it is prefetched once
 * and shared by every link to /posts/*, making navigation instant. Prerendered posts (generateStaticParams) still have
 * their full content in the HTML.
 */
export async function PostPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, related] = await Promise.all([getPost(id), getRelatedPosts(id)]);
  if (!post) notFound();

  return (
    <>
      {postJsonLd(post).map((data, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />
      ))}
      <PostDetailView post={post} related={related} />
      <ViewBeacon id={post.id} />
    </>
  );
}

/** Skeleton with the same layout as the detail page (title, lead, original post | archive) so content arriving doesn't shift the page. */
export function PostPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải bài đăng" className="animate-pulse motion-reduce:animate-none">
      <div className="mt-6 h-4 w-32 rounded bg-surface" />
      <div className="mt-6 max-w-[820px]">
        <div className="h-5 w-40 rounded-full bg-surface" />
        <div className="mt-4 h-8 w-full rounded bg-surface sm:h-10" />
        <div className="mt-2 h-8 w-3/5 rounded bg-surface sm:h-10" />
        <div className="mt-6 h-5 w-full rounded bg-surface" />
        <div className="mt-2 h-5 w-4/5 rounded bg-surface" />
      </div>
      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="border-t border-line pt-3">
          <div className="h-4 w-56 rounded bg-surface" />
          <div className="mt-5 h-4 w-full rounded bg-surface" />
          <div className="mt-2 h-4 w-2/3 rounded bg-surface" />
          <div className="mt-5 h-60 rounded bg-surface sm:h-72" />
        </div>
        <div className="border-t border-line pt-3">
          <div className="h-5 w-36 rounded bg-surface" />
          <div className="mt-4 h-24 rounded bg-surface" />
        </div>
      </div>
    </div>
  );
}
