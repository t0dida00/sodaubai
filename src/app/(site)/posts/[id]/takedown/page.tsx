import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SuggestButton } from "@/features/suggest/components/suggest-button";
import { TopBar } from "@/components/layout/top-bar";
import { TakedownForm } from "@/features/posts/components/takedown-form";
import { SearchBox } from "@/features/search/components/search-box";
import { SITE } from "@/lib/site";
import { getPost } from "@/server/posts";

export const metadata: Metadata = {
  title: `Yêu cầu gỡ bài · ${SITE.name}`,
  robots: { index: false, follow: false },
};

/** The form needs the post's id and title: read inside Suspense, so the page shell stays static (cacheComponents). */
async function TakedownContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) notFound();
  return <TakedownForm postId={post.id} postTitle={post.summary} />;
}

export default function TakedownPage({ params }: PageProps<"/posts/[id]/takedown">) {
  return (
    <>
      <TopBar search={<SearchBox />} actions={<SuggestButton />} />
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-10 sm:px-8">
        <h1 className="mt-8 font-serif text-[28px] font-bold leading-tight text-ink">Yêu cầu gỡ bài</h1>
        <p className="mt-3 max-w-[640px] text-[15px] text-muted">
          Nếu bạn được nêu tên trong bài viết, hoặc đại diện cho người được nêu tên, bạn có thể yêu cầu gỡ bản lưu khỏi{" "}
          {SITE.name}. Biên tập viên sẽ xem xét và liên hệ lại với bạn.
        </p>
        <Suspense fallback={<div aria-busy="true" className="mt-6 h-64 max-w-[640px] animate-pulse rounded bg-surface" />}>
          <TakedownContent params={params} />
        </Suspense>
      </main>
    </>
  );
}
