import { ArrowLeftIcon, MagnifyingGlassIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Section } from "@/components/ui/section";
import { State } from "@/components/ui/state";
import { AI_ENABLED } from "@/lib/features";
import { formatDateTime } from "@/lib/format";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { AdminPost, Topic } from "@/types/admin";
import { LinksEditor } from "../links-editor";
import { PostHistory } from "../post-history";
import { ReviewWorkspace } from "../review-workspace";

/** Loads the post for the logged-in editor (redirects to login otherwise) and renders the review screen. */
export async function ReviewPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { token } = await getEditor();
  let post: AdminPost;
  // The topics editors added are loaded on their own: the post is what the screen is for, so a backend
  // that cannot list them (an older one without /admin/topics) must still show the post, with the
  // built-in topics only, rather than turn its error into "Post not found".
  const topics = adminApi.listTopics(token).catch(() => [] as Topic[]);
  try {
    post = await adminApi.getPost(token, id);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <ReviewError notFound={error.status === 404} message={error.message} />;
  }
  return <ReviewView post={post} customTopics={await topics} />;
}

/** Remount keys: change whenever the saved data a client editor started from changes. */
const editableKey = (p: AdminPost) =>
  JSON.stringify([p.state, p.subject, p.location, p.summary, p.tags, p.categories, p.status]);

export function ReviewView({ post, customTopics = [] }: { post: AdminPost; customTopics?: Topic[] }) {
  return (
    <>
      <ReviewWorkspace
        key={editableKey(post)}
        post={post}
        customTopics={customTopics}
        aside={<ReviewAside post={post} />}
      />
      <Section title="News sources" className="mt-12">
        <p className="mt-1 text-[13px] text-muted">Reputable articles that verified the incident; shown at the end of the public page.</p>
        <LinksEditor key={JSON.stringify(post.verifiedLinks)} postId={post.id} links={post.verifiedLinks} />
      </Section>
      <Section title="History" className="mt-12 max-w-[720px]">
        <PostHistory history={post.history} />
      </Section>
    </>
  );
}

/** Read-only context next to the fields: AI analysis (when AI_ENABLED) and archive information. */
function ReviewAside({ post }: { post: AdminPost }) {
  const { archive } = post;
  return (
    <>
      {post.origin === "manual" ? (
        <Section title="Source">
          <p className="mt-2 text-[15px] leading-relaxed text-ink">
            Posted manually by an editor, not crawled.
          </p>
        </Section>
      ) : (
        AI_ENABLED && (
          <Section title="AI analysis">
            <p className="mt-2 text-[15px] leading-relaxed text-ink">{post.aiSummary.text}</p>
          </Section>
        )
      )}
      <Section title="Archive">
        <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px]">
          <dt className="text-muted">First crawled</dt>
          <dd className="text-ink">{formatDateTime(archive.firstCrawledAt)}</dd>
          <dt className="text-muted">Last updated</dt>
          <dd className="text-ink">{formatDateTime(archive.lastUpdatedAt)}</dd>
          <dt className="text-muted">Original post ID</dt>
          <dd className="break-all text-ink">{archive.externalId}</dd>
          <dt className="text-muted">Original post</dt>
          <dd className={archive.originalExists ? "text-ink" : "text-warn"}>
            {archive.originalExists ? "Still in the group" : "Deleted from the group"}
          </dd>
        </dl>
      </Section>
    </>
  );
}

function ReviewError({ notFound, message }: { notFound: boolean; message: string }) {
  return (
    <State
      icon={
        notFound ? (
          <MagnifyingGlassIcon size={28} className="text-muted" />
        ) : (
          <WarningCircleIcon size={28} className="text-danger" />
        )
      }
      title={notFound ? "Post not found" : "Could not load the post"}
      text={notFound ? "The post may have been deleted, or the address is wrong." : message}
      action={
        <Link href="/admin/posts" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark hover:underline">
          <ArrowLeftIcon size={14} aria-hidden /> Back to posts
        </Link>
      }
    />
  );
}

/** Same layout as the review screen, while the post loads. */
export function ReviewSkeleton() {
  return (
    <div aria-busy aria-label="Loading the post" className="pt-5">
      <div className="h-4 w-24 rounded bg-surface" />
      <div className="mt-4 h-4 w-72 rounded bg-surface" />
      <div className="mt-3 h-8 w-3/4 rounded bg-surface" />
      <div className="mt-5 h-[60px] border-y border-line" />
      <div className="mt-6 max-w-[760px] space-y-2.5">
        {[100, 96, 92, 98, 60].map((w, i) => (
          <div key={i} className="h-4 rounded bg-surface" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  );
}
