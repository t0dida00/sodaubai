"use client";

import { useMemo, type ReactNode } from "react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EChart } from "@/components/ui/echart";
import { formatDayMonth } from "@/lib/format";
import type { DayActivity, ValueCount } from "@/types/admin";
import {
  SERIES_LABEL,
  activityOption,
  viewsOption,
  tagItems,
  tagsOption,
  topicItems,
  topicsOption,
} from "../../lib/dashboard-charts";

/** The chart's numbers as a table, folded under it: the same data without color or hover. */
function NumbersTable({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="w-fit rounded text-[13px] text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand">
        Show data
      </summary>
      <div className="mt-1">{children}</div>
    </details>
  );
}

const dayColumn: Column<DayActivity> = {
  key: "date",
  header: "Day",
  className: "whitespace-nowrap",
  cell: (d) => formatDayMonth(d.date),
};
const countColumn = (key: keyof typeof SERIES_LABEL): Column<DayActivity> => ({
  key,
  header: SERIES_LABEL[key],
  className: "text-right tabular-nums",
  cell: (d) => d[key],
});

/** New posts and published posts per day. */
export function ActivityChart({ days }: { days: DayActivity[] }) {
  const option = useMemo(() => activityOption(days), [days]);
  const total = (key: "newPosts" | "published") => days.reduce((n, d) => n + d[key], 0);
  return (
    <>
      <EChart
        option={option}
        height={260}
        className="mt-3"
        label={`Chart of ${days.length} days: ${total("newPosts")} new posts, ${total("published")} published`}
      />
      <NumbersTable>
        <DataTable
          label="New and published posts per day"
          columns={[dayColumn, countColumn("newPosts"), countColumn("published")]}
          rows={[...days].reverse()}
          rowKey={(d) => d.date}
          minWidth={280}
        />
      </NumbersTable>
    </>
  );
}

/** Views of the public post pages per day. */
export function ViewsChart({ days }: { days: DayActivity[] }) {
  const option = useMemo(() => viewsOption(days), [days]);
  const total = days.reduce((n, d) => n + d.views, 0);
  return (
    <>
      <EChart option={option} height={140} className="mt-2" label={`Chart of post views over ${days.length} days: ${total} in all`} />
      <NumbersTable>
        <DataTable
          label="Post views per day"
          columns={[dayColumn, countColumn("views")]}
          rows={[...days].reverse()}
          rowKey={(d) => d.date}
          minWidth={200}
        />
      </NumbersTable>
    </>
  );
}

/** The share of each value (topics, tags) as a donut; the table lists every value, also those folded into "Other". */
function ShareChart({
  items,
  option,
  label,
  tableLabel,
  header,
}: {
  items: { label: string; count: number }[];
  option: ReturnType<typeof topicsOption>;
  label: string;
  tableLabel: string;
  header: string;
}) {
  return (
    <>
      <EChart
        option={option}
        height={180}
        className="mt-2"
        label={`${label}: ${items.map((i) => `${i.label} ${i.count}`).join(", ")}`}
      />
      <NumbersTable>
        <DataTable
          label={tableLabel}
          columns={[
            { key: "label", header, cell: (i) => i.label },
            { key: "count", header: "Posts", className: "text-right tabular-nums", cell: (i) => i.count },
          ]}
          rows={items}
          rowKey={(i) => i.label}
          minWidth={200}
        />
      </NumbersTable>
    </>
  );
}

/** Topics of recent posts, biggest first. */
export function TopicsChart({ topics }: { topics: ValueCount[] }) {
  const option = useMemo(() => topicsOption(topics), [topics]);
  return <ShareChart items={topicItems(topics)} option={option} label="Topics chart" tableLabel="Posts per topic" header="Topic" />;
}

/** Tags of recent posts, biggest first. */
export function TagsChart({ tags }: { tags: ValueCount[] }) {
  const option = useMemo(() => tagsOption(tags), [tags]);
  return <ShareChart items={tagItems(tags)} option={option} label="Tags chart" tableLabel="Posts per tag" header="Tag" />;
}
