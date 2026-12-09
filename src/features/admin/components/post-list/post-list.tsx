import {
  ArrowClockwiseIcon,
  CheckCircleIcon,
  TrayIcon,
  WarningCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Pagination, pageCount } from "@/components/ui/pagination";
import { State } from "@/components/ui/state";
import {
  ADMIN_STATES,
  DRAFT_PATIENCE_HOURS,
  EXPIRING_WITHIN_HOURS,
  RELEVANCE_LABEL,
} from "@/lib/constants";
import {
  adminListHref,
  defaultFilters,
  defaultRelevance,
  isFiltered,
  parseListParams,
  type ListFilters,
} from "../../lib/list-params";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { AdminPostList, AdminState, Relevance } from "@/types/admin";
import { BulkPostTable } from "./post-bulk-table";
import { PostFilters } from "./post-filters";

export { COMPACT_COLUMNS, PostTable } from "./post-table";

/** Loads one page of a tab for the logged-in editor (redirects to login otherwise). */
export async function AdminPostListContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { state, page, filters } = parseListParams(await searchParams);
  const { token } = await getEditor();
  let data: AdminPostList;
  // The channels only feed the filter: without them the list still shows
  const channels = adminApi.listChannels(token).catch(() => []);
  try {
    data = await adminApi.listPosts(token, state, page, filters);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return (
      <State
        icon={<WarningCircleIcon size={28} className="text-danger" />}
        title="Could not load posts"
        text={error.message}
        action={
          <Link
            href={adminListHref(state, page, filters)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark hover:underline"
          >
            <ArrowClockwiseIcon size={14} aria-hidden /> Try again
          </Link>
        }
      />
    );
  }
  return (
    <PostListView
      data={data}
      state={state}
      filters={filters}
      channels={await channels}
    />
  );
}

/**
 * Tabs by review state with counts, the filters, then the posts of the current tab as a table with quick actions
 * per row and bulk actions on the selected rows.
 * The counts are those of the current filters. Tabs keep the channel and origin filters; the label goes back to each
 * tab's own default (Relevant on the review queue).
 */
export function PostListView({
  data,
  state,
  filters = defaultFilters(state),
  channels = [],
}: {
  data: AdminPostList;
  state: AdminState;
  filters?: ListFilters;
  channels?: { id: string; name: string }[];
}) {
  const offset = (data.page - 1) * data.pageSize;
  return (
    <>
      <StateTabs counts={data.counts} current={state} filters={filters} />
      <PostFilters
        state={state}
        filters={filters}
        channels={channels.map(({ id, name }) => ({ id, name }))}
      />
      {state === "draft" && (
        <p className="mt-2 text-[13px] text-muted">
          Crawled posts nobody handles within {DRAFT_PATIENCE_HOURS} hours are
          rejected automatically.
        </p>
      )}
      {state === "draft" && (
        <ExpiringElsewhere expiring={data.expiringDrafts} filters={filters} />
      )}
      <BulkPostTable
        posts={data.items}
        state={state}
        offset={offset}
        empty={
          isFiltered(filters) ? (
            <NoMatch state={state} />
          ) : (
            <EmptyTab state={state} />
          )
        }
      />
      {data.items.length > 0 && (
        <Pagination
          href={(n) => adminListHref(state, n, filters)}
          page={data.page}
          count={pageCount({ matched: data.total, pageSize: data.pageSize })}
          from={offset + 1}
          to={offset + data.items.length}
          lang="en"
        />
      )}
    </>
  );
}

function StateTabs({
  counts,
  current,
  filters,
}: {
  counts: Record<AdminState, number>;
  current: AdminState;
  filters: ListFilters;
}) {
  return (
    <nav aria-label="Post state" className="mt-5 border-b border-line">
      <ul className="-mb-px flex gap-6 overflow-x-auto">
        {ADMIN_STATES.map(({ value, label }) => {
          const active = value === current;
          return (
            <li key={value} className="shrink-0">
              <Link
                href={adminListHref(value, 1, {
                  ...filters,
                  relevance: active
                    ? filters.relevance
                    : defaultRelevance(value),
                })}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[15px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand ${
                  active
                    ? "border-brand font-semibold text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {label}
                <span
                  className={`min-w-6 rounded-full px-1.5 text-center text-xs font-semibold tabular-nums leading-5 ${
                    active ? "bg-ink text-white" : "bg-surface text-muted"
                  }`}
                >
                  {counts[value] ?? 0}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const EMPTY: Record<AdminState, { title: string; text: string }> = {
  draft: {
    title: "No posts left to review",
    text: "New posts show here when they are crawled or posted manually.",
  },
  published: {
    title: "No published posts yet",
    text: "Posts that are reviewed and published go here.",
  },
  rejected: {
    title: "No rejected posts",
    text: "Rejected posts stay here and can be moved back to review.",
  },
  removed: {
    title: "No revoked posts",
    text: "Published posts that were denied and taken off the public site go here.",
  },
};

/** Nothing in this tab matches the filters: say so and offer the whole tab. */
function NoMatch({ state }: { state: AdminState }) {
  return (
    <State
      icon={<TrayIcon size={28} className="text-muted" />}
      title="No posts match the filters"
      text="Change the filters or see every post in this tab."
      action={
        <Link
          href={adminListHref(state, 1, { relevance: "all" })}
          className="mt-3 inline-flex text-sm font-semibold text-brand-dark hover:underline"
        >
          Show all
        </Link>
      }
    />
  );
}

function EmptyTab({ state }: { state: AdminState }) {
  const Icon = state === "draft" ? CheckCircleIcon : TrayIcon;
  return (
    <State icon={<Icon size={28} className="text-muted" />} {...EMPTY[state]} />
  );
}

/** Same shape as the table, while the list loads. */
export function PostListSkeleton() {
  return (
    <div aria-busy aria-label="Loading posts">
      <div className="mt-5 flex gap-6 border-b border-line py-3">
        {[88, 72, 92, 60].map((w) => (
          <div
            key={w}
            className="h-4 rounded bg-surface"
            style={{ width: w }}
          />
        ))}
      </div>
      <div className="flex gap-5 border-b border-line py-3">
        {[150, 150, 150].map((w, i) => (
          <div
            key={i}
            className="h-9 rounded-lg bg-surface"
            style={{ width: w }}
          />
        ))}
      </div>
      <div className="mt-1 border-b border-line py-3">
        <div className="h-3.5 w-1/2 rounded bg-surface" />
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="flex items-start gap-6 border-b border-line py-4"
        >
          <div className="h-4 w-20 rounded bg-surface" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-surface" />
            <div className="h-3.5 w-48 rounded bg-surface" />
          </div>
          <div className="h-8 w-36 rounded-full bg-surface" />
        </div>
      ))}
    </div>
  );
}

/**
 * Drafts about to be rejected by the system under a label the queue is not showing (it opens on Relevant only), with
 * a link to them: so no post expires unseen.
 */
function ExpiringElsewhere({
  expiring,
  filters,
}: {
  expiring?: Record<Relevance, number>;
  filters: ListFilters;
}) {
  if (!expiring || filters.relevance === "all") return null;
  const hidden = (Object.keys(RELEVANCE_LABEL) as Relevance[]).filter(
    (r) => r !== filters.relevance && expiring[r] > 0,
  );
  if (hidden.length === 0) return null;
  return (
    <p
      role="status"
      className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink"
    >
      <WarningIcon
        size={16}
        weight="fill"
        aria-hidden
        className="shrink-0 text-warn"
      />
      {hidden.map((r) => (
        <span key={r}>
          {expiring[r]} {RELEVANCE_LABEL[r]} post{expiring[r] === 1 ? "" : "s"} will be rejected automatically within the next{" "}
          {EXPIRING_WITHIN_HOURS} hours.{" "}
          <Link
            href={adminListHref("draft", 1, { ...filters, relevance: r })}
            className="font-semibold text-brand-dark hover:underline"
          >
            Xem
          </Link>
        </span>
      ))}
    </p>
  );
}
