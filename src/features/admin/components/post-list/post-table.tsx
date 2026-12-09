import {
  ArrowUpRightIcon,
  CopySimpleIcon,
  CrosshairIcon,
  MapPinIcon,
  UsersIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { POST_ORIGIN_LABEL, RELEVANCE_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { AdminPostSummary, AdminState, Relevance } from "@/types/admin";
import { removalText } from "../../lib/removal";
import { sourceName } from "../../lib/source";
import { PostStateActions } from "../post-state-actions";

/*
 * The posts table and its columns. No hooks and nothing server-only, so the server-rendered lists (dashboard) and the
 * client-side table with bulk selection (post-bulk-table) share it.
 */

/** Id of the row's title, which the row's controls are described by. */
export const titleId = (post: AdminPostSummary) => `admin-post-${post.id}`;

/**
 * The post, linking to its review screen; under it the subject (unless it just repeats the participants) and how many posts with the same content were set
 * aside as its duplicates. `details` adds the place and the participants, for tables without those columns.
 */
function PostTitle({
  post,
  details = false,
}: {
  post: AdminPostSummary;
  details?: boolean;
}) {
  // A subject taken over from the participants ("Accept" on the review screen) would only repeat them
  const subject =
    post.subject && post.subject.name !== post.participants.join(", ")
      ? post.subject.name
      : null;
  return (
    <div className="min-w-[220px] max-w-[560px]">
      <Link
        id={titleId(post)}
        href={`/admin/posts/${post.id}`}
        className="line-clamp-2 font-semibold leading-snug text-ink underline-offset-[3px] hover:text-brand-dark hover:underline focus-visible:outline-2 focus-visible:outline-brand"
      >
        {post.summary}
      </Link>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted empty:hidden">
        {subject && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <CrosshairIcon size={14} aria-hidden className="text-faint" />
            {subject}
          </span>
        )}
        {details && post.location && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPinIcon size={14} aria-hidden className="text-faint" />
            {post.location}
          </span>
        )}
        {details && post.participants.length > 0 && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <UsersIcon size={14} aria-hidden className="shrink-0 text-faint" />
            <span className="sr-only">Parties involved: </span>
            {post.participants.join(", ")}
          </span>
        )}
        {post.duplicates > 0 && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <CopySimpleIcon size={14} aria-hidden className="text-faint" />+
            {post.duplicates} duplicate{post.duplicates === 1 ? "" : "s"}
          </span>
        )}
      </p>
    </div>
  );
}

/** Where the post comes from, opening the original post in a new tab; a dash when it has no usable address. */
function SourceLink({ post }: { post: AdminPostSummary }) {
  const name = sourceName(post.url);
  if (!name) return <span className="text-faint">—</span>;
  return (
    <a
      href={post.url}
      target="_blank"
      rel="ugc nofollow noopener noreferrer"
      aria-label={`Open the original post on ${name}`}
      aria-describedby={titleId(post)}
      className="inline-flex max-w-full items-center gap-1 font-medium text-ink underline-offset-[3px] hover:text-brand-dark hover:underline focus-visible:outline-2 focus-visible:outline-brand"
    >
      <span className="truncate">{name}</span>
      <ArrowUpRightIcon
        size={13}
        weight="bold"
        aria-hidden
        className="shrink-0 text-faint"
      />
    </a>
  );
}

/** "#": position across pages (`offset` = posts on the previous pages). */
const indexColumn = (offset: number): Column<AdminPostSummary> => ({
  key: "index",
  header: "#",
  className: "w-[48px] whitespace-nowrap tabular-nums text-muted",
  card: "none",
  cell: (_post, i) => offset + i + 1,
});

/** On a card (phones): "Original post" on the left of the actions; the table has its "Source" column instead. */
function OriginalPostButton({ post }: { post: AdminPostSummary }) {
  if (!sourceName(post.url)) return <span className="md:hidden" />;
  return (
    <a
      href={post.url}
      target="_blank"
      rel="ugc nofollow noopener noreferrer"
      aria-describedby={titleId(post)}
      className={buttonClass("secondary", "md:hidden", "sm")}
    >
      Original post
      <ArrowUpRightIcon size={13} weight="bold" aria-hidden />
    </a>
  );
}

const actionsColumn: Column<AdminPostSummary> = {
  key: "actions",
  header: <span className="sr-only">Actions</span>,
  className: "w-[200px] text-right",
  card: "actions",
  cell: (post) => (
    <div className="flex items-start justify-between gap-2 md:justify-end">
      <OriginalPostButton post={post} />
      <PostStateActions
        id={post.id}
        state={post.state}
        describedBy={titleId(post)}
      />
    </div>
  ),
};

const RELEVANCE_STYLE: Record<Relevance, { dot: string; text: string }> = {
  relevant: { dot: "bg-brand", text: "font-semibold text-ink" },
  irrelevant: { dot: "bg-faint", text: "text-muted" },
  unknown: { dot: "border border-faint", text: "text-faint" },
};

/** Whether the post is drama or breaking news, as the classifier judged it. */
function RelevanceMark({ relevance }: { relevance: Relevance }) {
  const style = RELEVANCE_STYLE[relevance] ?? RELEVANCE_STYLE.unknown;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] ${style.text}`}
    >
      <span
        aria-hidden
        className={`size-2 shrink-0 rounded-full ${style.dot}`}
      />
      {RELEVANCE_LABEL[relevance] ?? RELEVANCE_LABEL.unknown}
    </span>
  );
}

/** A field the post gives no information for. */
const Blank = () => (
  <span data-blank className="text-faint">
    —
  </span>
);

export const relevanceColumn: Column<AdminPostSummary> = {
  key: "relevance",
  header: "Relevance",
  className: "w-[110px] whitespace-nowrap",
  card: "badge",
  cell: (post) => <RelevanceMark relevance={post.relevance} />,
};

export const COLUMNS: Column<AdminPostSummary>[] = [
  relevanceColumn,
  {
    key: "post",
    header: "Post",
    card: "title",
    cell: (post) => <PostTitle post={post} />,
  },
  {
    key: "location",
    header: "Location",
    className: "w-[150px]",
    card: "meta",
    cell: (post) =>
      post.location ? (
        <span className="text-ink">{post.location}</span>
      ) : (
        <Blank />
      ),
  },
  {
    key: "participants",
    header: "Participants",
    className: "w-[190px]",
    card: "meta",
    cell: (post) =>
      post.participants.length > 0 ? (
        <span className="text-ink">{post.participants.join(", ")}</span>
      ) : (
        <Blank />
      ),
  },
  {
    key: "author",
    header: "Author",
    className: "w-[150px]",
    cell: (post) =>
      post.author ? <span className="text-ink">{post.author}</span> : <Blank />,
  },
  {
    key: "group",
    header: "Channel",
    className: "w-[160px]",
    cell: (post) => <span className="text-ink">{post.group}</span>,
  },
  {
    key: "postedAt",
    header: "Posted",
    className: "w-[150px] whitespace-nowrap",
    card: "meta",
    cell: (post) => (
      <>
        <time dateTime={post.postedAt} className="tabular-nums text-muted">
          {formatDateTime(post.postedAt)}
        </time>
        {/* A crawled draft left alone is rejected by the system at this time */}
        {post.expiresAt && (
          <span className="mt-0.5 block text-[12px] text-faint">
            Auto-rejected at{" "}
            <time dateTime={post.expiresAt} className="tabular-nums">
              {formatDateTime(post.expiresAt)}
            </time>
          </span>
        )}
      </>
    ),
  },
  {
    key: "source",
    header: "Source",
    className: "w-[120px] whitespace-nowrap",
    cell: (post) => <SourceLink post={post} />,
  },
  {
    key: "origin",
    header: "Source type",
    className: "w-[100px] whitespace-nowrap",
    cell: (post) => (
      <span className="text-muted">{POST_ORIGIN_LABEL[post.origin]}</span>
    ),
  },
  actionsColumn,
];

/** "Reason": why a taken-down post was taken down (the "Taken down" tab). */
export const removalColumn: Column<AdminPostSummary> = {
  key: "removal",
  header: "Reason",
  className: "w-[220px]",
  cell: (post) =>
    post.removal ? (
      <span className="text-ink [overflow-wrap:anywhere]">
        {removalText(post.removal)}
      </span>
    ) : (
      <Blank />
    ),
};

/** The columns of a tab: the "Taken down" tab adds the reason before the actions. */
export const columnsFor = (state: AdminState) =>
  state === "removed"
    ? [...COLUMNS.slice(0, -1), removalColumn, COLUMNS.at(-1)!]
    : COLUMNS;

/**
 * Posts numbered ("#"), with their channel, time, source (link to the original), origin and the state changes allowed from where they are.
 * `offset` is the number of posts on the previous pages, so numbering continues across pages. On phones each post is a
 * card: title and label, then place · participants · time, the actions, and the rest under "More details".
 */
export function PostTable({
  posts,
  empty,
  columns = COLUMNS,
  offset = 0,
  minWidth = 1550,
  leading = [],
}: {
  posts: AdminPostSummary[];
  empty?: ReactNode;
  columns?: Column<AdminPostSummary>[];
  offset?: number;
  minWidth?: number;
  /** Columns put before "#" (the selection checkboxes). */
  leading?: Column<AdminPostSummary>[];
}) {
  return (
    <DataTable
      label="Posts"
      columns={[...leading, indexColumn(offset), ...columns]}
      rows={posts}
      rowKey={(p) => p.id}
      empty={empty}
      minWidth={minWidth}
      className="mt-1"
      cards
    />
  );
}

/** Columns for narrow places (dashboard): the classifier's label, the post with its author, channel and time, actions ("#" is added by PostTable). */
export const COMPACT_COLUMNS: Column<AdminPostSummary>[] = [
  relevanceColumn,
  {
    key: "post",
    header: "Post",
    card: "title",
    cell: (post) => (
      <div className="min-w-0">
        <PostTitle post={post} details />
        <p className="mt-0.5 text-[13px] text-muted">
          {post.author && (
            <>
              <span className="sr-only">Author: </span>
              {post.author} ·{" "}
            </>
          )}
          <span className="font-medium text-ink">{post.group}</span> ·{" "}
          <time dateTime={post.postedAt}>{formatDateTime(post.postedAt)}</time>
          {post.origin === "manual" && " · Manual"}
        </p>
      </div>
    ),
  },
  actionsColumn,
];
