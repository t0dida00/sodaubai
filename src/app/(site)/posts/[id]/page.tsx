import type { Metadata } from "next";
import { Suspense } from "react";
import { PostPageContent, PostPageSkeleton } from "@/features/posts/components/post-page";
import { postMetadata } from "@/features/posts/lib/seo";
import { SearchBox } from "@/features/search/components/search-box";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { TopBar } from "@/components/layout/top-bar";
import { SITE } from "@/lib/site";
import { getPost, listPostIds } from "@/server/posts";

/** Placeholder id used when there are no posts yet: cacheComponents requires at least one param. */
const NO_POSTS_PLACEHOLDER = "__placeholder__";

/**
 * Prerender every post at build time: with ids known ahead, reading `params` and per-post metadata can still be
 * prerendered (cacheComponents). New posts (ids not listed here) are rendered on first visit and then cached.
 */
export async function generateStaticParams() {
  const ids = await listPostIds();
  return (ids.length ? ids : [NO_POSTS_PLACEHOLDER]).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const post = await getPost((await params).id);
  if (!post) return { title: `Không tìm thấy bài đăng · ${SITE.name}`, robots: { index: false } };
  return postMetadata(post);
}

/**
 * Don't await `params` here: the id is data specific to one URL. The page shell (TopBar) sits outside Suspense so it is shared
 * by every post and prefetched before clicking; the part that reads the id is inside Suspense (Partial Prefetching, instant navigation).
 */
export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <div className="flex-1">
      <TopBar search={<SearchBox />} actions={<SuggestButton />} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-8">
        <Suspense fallback={<PostPageSkeleton />}>
          <PostPageContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
