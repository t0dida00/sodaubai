import {
  ArrowRightIcon,
  CheckCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { Section } from "@/components/ui/section";
import { EXPIRING_WITHIN_HOURS, RELEVANCE_LABEL } from "@/lib/constants";
import { AI_ENABLED } from "@/lib/features";
import { formatCount } from "@/lib/format";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { AdminPostSummary, Dashboard, Relevance } from "@/types/admin";
import { adminListHref } from "../../lib/list-params";
import { LoadError } from "../admin-page";
import { COMPACT_COLUMNS, PostTable } from "../post-list";
import { ActivityChart, TagsChart, TopicsChart, ViewsChart } from "../dashboard-charts";

/** Loads the dashboard for the logged-in editor (redirects to login otherwise). */
export async function DashboardContent() {
  const { token } = await getEditor();
  let data: Dashboard;
  try {
    data = await adminApi.dashboard(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return (
      <LoadError
        title="Could not load the dashboard"
        message={error.message}
        retryHref="/admin"
      />
    );
  }
  return <DashboardView data={data} />;
}

/**
 * What needs attention first: the key numbers, problems with the pipeline, the drafts to review (newest first),
 * then what people are talking about and searching for.
 */
export function DashboardView({ data }: { data: Dashboard }) {
  const draft = data.posts.draft ?? 0;
  const botsActive = data.bots.active ?? 0;
  const botsTotal = Object.values(data.bots).reduce(
    (sum, n) => sum + (n ?? 0),
    0,
  );
  return (
    <>
      {/* 1px gaps over a gray background draw the rules between the cells */}
      <dl className="mt-6 grid grid-cols-2 gap-px border-y border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        <Metric
          label="Total posts"
          value={formatCount(data.posts.total ?? 0)}
        />
        <Metric
          label="To review"
          value={draft}
          tone={draft > 0 ? "warn" : undefined}
          href="/admin/posts"
          note={draft > 0 ? "Open the queue" : "All reviewed"}
        />
        <Metric
          label="Published"
          value={formatCount(data.posts.published ?? 0)}
          note={`+${data.publishedInPeriod} in ${data.periodDays} days`}
        />
        <Metric
          label="Channels tracked"
          value={data.channels.active}
          note={`of ${data.channels.total} channels`}
          href="/admin/channels"
        />
        <Metric
          label="Bots active"
          value={botsActive}
          note={`of ${botsTotal} accounts`}
          href="/admin/bots"
        />
        {AI_ENABLED ? (
          <Metric
            label="AI Automation"
            value={data.automationEnabled ? "On" : "Off"}
            note={`${data.workers.online}/${data.workers.total} workers online`}
            href="/admin/automation"
          />
        ) : (
          // Keeps the six cells of the grid while the automation screen is hidden
          <Metric
            label="Searches"
            value={formatCount(data.trend.slice(-data.periodDays).reduce((n, d) => n + d.searches, 0))}
            note={`in ${data.periodDays} days`}
          />
        )}
      </dl>

      <Alerts data={data} />

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-10">
          <Section title={`Activity, last ${data.trend.length} days`}>
            <p className="mt-1 text-[13px] text-muted">
              New posts in the queue and posts published, per day.
            </p>
            {data.trend.some((d) => d.newPosts > 0 || d.published > 0) ? (
              <ActivityChart days={data.trend} />
            ) : (
              <p className="mt-3 text-sm text-muted">No new or published posts in the last {data.trend.length} days.</p>
            )}
          </Section>
          <Section title="Posts to review">
            <ReviewQueue items={data.reviewQueue} total={draft} />
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <Section title="Hot keywords">
            <p className="mt-1 text-[13px] text-muted">
              Post views per day, and the subjects of the posts read the most in the last{" "}
              {data.periodDays} days.
            </p>
            {data.trend.some((d) => d.views > 0) && <ViewsChart days={data.trend} />}
            <Ranking
              items={data.hotKeywords.map((k) => ({
                label: k.keyword,
                count: k.views,
              }))}
              empty="No post views yet."
              unit="views"
            />
          </Section>
          <Section title="Hot topics">
            <p className="mt-1 text-[13px] text-muted">
              By new posts in the last {data.periodDays} days.
            </p>
            {data.hotTopics.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No new posts yet.</p>
            ) : (
              <TopicsChart topics={data.hotTopics} />
            )}
          </Section>
          <Section title="Top tags">
            <p className="mt-1 text-[13px] text-muted">By new posts in the last {data.periodDays} days.</p>
            {data.hotTags.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No tags yet.</p>
            ) : (
              <TagsChart tags={data.hotTags} />
            )}
          </Section>
        </div>
      </div>
    </>
  );
}

/** One number of the top row; with `href` the whole cell links to the page behind it (through the label). */
function Metric({
  label,
  value,
  note,
  href,
  tone,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  href?: string;
  tone?: "warn";
}) {
  return (
    <div
      className={`group relative bg-white px-4 py-4 ${href ? "transition hover:bg-surface" : ""}`}
    >
      <dt className="text-[13px] text-muted">
        {href ? (
          <Link
            href={href}
            className="after:absolute after:inset-0 group-hover:text-ink focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand"
          >
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd
        className={`mt-1 text-[28px] font-bold leading-none tabular-nums ${tone === "warn" ? "text-warn" : "text-ink"}`}
      >
        {value}
      </dd>
      {note && <dd className="mt-1.5 text-[13px] text-muted">{note}</dd>}
      {href && (
        <ArrowRightIcon
          size={14}
          aria-hidden
          className="absolute right-3 top-4 text-faint opacity-0 transition group-hover:opacity-100"
        />
      )}
    </div>
  );
}

/**
 * Problems that need a person: crawled drafts about to be rejected by the system, crawler accounts that need a person,
 * workers that stopped reporting.
 */
function Alerts({ data }: { data: Dashboard }) {
  const blocked = (data.bots.checkpoint ?? 0) + (data.bots.error ?? 0);
  const offline = data.workers.total - data.workers.online;
  const alerts: { text: string; href: string; link: string }[] = [];
  for (const relevance of Object.keys(RELEVANCE_LABEL) as Relevance[]) {
    const n = data.expiringDrafts?.[relevance] ?? 0;
    if (n > 0)
      alerts.push({
        text: `${n} ${RELEVANCE_LABEL[relevance]} post${n === 1 ? "" : "s"} nobody handled will be rejected automatically in the next ${EXPIRING_WITHIN_HOURS} hours.`,
        href: adminListHref("draft", 1, { relevance }),
        link: "See posts",
      });
  }
  if (blocked > 0)
    alerts.push({
      text: `${blocked} bot account${blocked === 1 ? " is" : "s are"} in checkpoint or error; the crawler stopped ${blocked === 1 ? "it" : "them"}, fix on the crawler machine.`,
      href: "/admin/bots",
      link: "See bots",
    });
  if (AI_ENABLED && data.automationEnabled && offline > 0)
    alerts.push({
      text: `${offline} worker${offline === 1 ? " is" : "s are"} not reporting: new posts may not be crawled or analyzed.`,
      href: "/admin/automation",
      link: "See automation",
    });
  if (AI_ENABLED && !data.automationEnabled)
    alerts.push({
      text: "AI Automation is off: no new posts are crawled or analyzed.",
      href: "/admin/settings",
      link: "Open settings",
    });
  if (alerts.length === 0) return null;
  return (
    <Section title="Needs attention" className="mt-8">
      <ul aria-label="Needs attention" className="mt-1">
        {alerts.map((a) => (
          <li key={a.href} className="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-line py-2.5 text-sm last:border-b-0">
            <WarningIcon size={18} weight="fill" aria-hidden className="mt-px shrink-0 text-warn" />
            <span className="min-w-0 flex-1 text-ink">{a.text}</span>
            <Link href={a.href} className="font-semibold text-brand-dark hover:underline">
              {a.link}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ReviewQueue({
  items,
  total,
}: {
  items: AdminPostSummary[];
  total: number;
}) {
  if (items.length === 0) {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm text-muted">
        <CheckCircleIcon size={18} aria-hidden className="text-brand" /> No
        posts left to review.
      </p>
    );
  }
  return (
    <>
      <PostTable posts={items} columns={COMPACT_COLUMNS} minWidth={660} />
      {/* "All": the posts page opens on Relevant posts by default, so the link asks for every label */}
      <Link
        href={adminListHref("draft", 1, { relevance: "all" })}
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark hover:underline"
      >
        See all {total} posts pending review{" "}
        <ArrowRightIcon size={14} aria-hidden />
      </Link>
    </>
  );
}

/** Numbered list with a thin bar proportional to the top count. */
function Ranking({
  items,
  empty,
  unit,
}: {
  items: { label: string; count: number }[];
  empty: string;
  unit: string;
}) {
  if (items.length === 0)
    return <p className="mt-3 text-sm text-muted">{empty}</p>;
  const max = Math.max(...items.map((i) => i.count));
  return (
    <ol className="mt-2">
      {items.map((item, i) => (
        <li
          key={item.label}
          className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-2 py-1.5"
        >
          <span className="text-[13px] tabular-nums text-faint">{i + 1}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm text-ink">
              {item.label}
            </span>
            <span
              aria-hidden
              className="mt-1 block h-1 rounded-full bg-surface"
            >
              <span
                className="block h-full rounded-full bg-brand/60"
                style={{ width: `${(item.count / max) * 100}%` }}
              />
            </span>
          </span>
          <span className="text-[13px] tabular-nums text-muted">
            {formatCount(item.count)}
            <span className="sr-only"> {unit}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-busy aria-label="Loading the dashboard">
      <div className="mt-6 grid grid-cols-2 gap-px border-y border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="space-y-2 bg-white px-4 py-4">
            <div className="h-3.5 w-20 rounded bg-surface" />
            <div className="h-7 w-12 rounded bg-surface" />
          </div>
        ))}
      </div>
      <div className="mt-10 space-y-3">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-12 rounded bg-surface" />
        ))}
      </div>
    </div>
  );
}
