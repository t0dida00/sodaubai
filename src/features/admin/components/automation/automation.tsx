import { ArrowRightIcon, RobotIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Section } from "@/components/ui/section";
import { DataTable, type Column } from "@/components/ui/data-table";
import { State } from "@/components/ui/state";
import { RUN_KIND_LABEL, WORKER_KIND_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { getEditor } from "@/server/admin-session";
import type { AutomationOverview, AutomationRun, RunKind, Worker } from "@/types/admin";
import { LoadError } from "../admin-page";
import { OnlineMark, RunStatusBadge } from "../marks";

const KINDS: RunKind[] = ["crawl", "analyze", "media"];

export async function AutomationContent() {
  const { token } = await getEditor();
  let data: AutomationOverview;
  try {
    data = await adminApi.automation(token);
  } catch (error) {
    if (!(error instanceof AdminApiError)) throw error;
    return <LoadError title="Could not load automation status" message={error.message} retryHref="/admin/automation" />;
  }
  return <AutomationView data={data} />;
}

/** Read-only status of the pipeline: switches and model, workers, the last 24 hours per step, the latest runs. */
export function AutomationView({ data }: { data: AutomationOverview }) {
  return (
    <>
      <dl className="mt-6 grid grid-cols-1 gap-px border-y border-line bg-line sm:grid-cols-3">
        <div className="bg-white px-4 py-4">
          <dt className="text-[13px] text-muted">Automation</dt>
          <dd className="mt-1.5">
            <OnlineMark online={data.enabled} on="On" off="Off" />
          </dd>
        </div>
        <div className="bg-white px-4 py-4">
          <dt className="text-[13px] text-muted">Crawler</dt>
          <dd className="mt-1.5">
            <OnlineMark online={data.enabled && data.crawlEnabled} on="Crawling" off="Crawling stopped" />
          </dd>
        </div>
        <div className="bg-white px-4 py-4">
          <dt className="text-[13px] text-muted">Analysis model</dt>
          <dd className="mt-1.5 truncate font-mono text-[13px] text-ink">{data.model || "No model chosen"}</dd>
        </div>
      </dl>
      <p className="mt-2 text-[13px] text-muted">
        Turn on, off and change the model in{" "}
        <Link href="/admin/settings" className="inline-flex items-center gap-1 font-semibold text-brand-dark hover:underline">
          Settings <ArrowRightIcon size={12} aria-hidden />
        </Link>
      </p>

      <Section title="Last 24 hours" className="mt-10">
        <dl className="mt-3 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-3">
          {KINDS.map((kind) => {
            const s = data.last24h[kind] ?? { succeeded: 0, failed: 0, running: 0, skipped: 0, items: 0 };
            return (
              <div key={kind}>
                <dt className="text-sm font-semibold text-ink">{RUN_KIND_LABEL[kind]}</dt>
                <dd className="mt-1 text-[28px] font-bold leading-none tabular-nums text-ink">
                  {s.items}
                  <span className="ml-1.5 text-sm font-normal text-muted">{ITEM_UNIT[kind]}</span>
                </dd>
                <dd className="mt-2 flex flex-wrap gap-x-3 text-[13px] text-muted">
                  <span>{s.succeeded} succeeded</span>
                  <span className={s.failed ? "font-semibold text-danger" : ""}>{s.failed} failed</span>
                  {s.running > 0 && <span className="text-warn">{s.running} running</span>}
                </dd>
              </div>
            );
          })}
        </dl>
      </Section>

      <Section title="Worker" className="mt-10">
        <DataTable
          label="Worker"
          columns={WORKER_COLUMNS}
          rows={data.workers}
          rowKey={(w) => w.id}
          empty={<p className="mt-3 text-sm text-muted">No worker has reported yet.</p>}
          minWidth={640}
          className="mt-1"
        />
      </Section>

      <Section title="Recent runs" className="mt-10">
        <DataTable
          label="Recent runs"
          columns={RUN_COLUMNS}
          rows={data.runs}
          rowKey={(r) => r.id}
          empty={
            <State
              icon={<RobotIcon size={28} className="text-muted" />}
              title="No runs yet"
              text="Crawls, analyses and blurring runs will show here."
            />
          }
          minWidth={860}
          className="mt-1"
        />
      </Section>
    </>
  );
}

const WORKER_COLUMNS: Column<Worker>[] = [
  { key: "id", header: "Worker", cell: (w) => <span className="font-mono text-ink">{w.id}</span> },
  { key: "kind", header: "Kind", className: "w-[140px]", cell: (w) => WORKER_KIND_LABEL[w.kind] ?? w.kind },
  { key: "version", header: "Version", className: "w-[100px] whitespace-nowrap", cell: (w) => <span className="text-muted">{w.version}</span> },
  { key: "online", header: "Status", className: "w-[130px]", cell: (w) => <OnlineMark online={w.online} /> },
  {
    key: "lastSeenAt",
    header: "Last seen",
    className: "w-[150px] whitespace-nowrap",
    cell: (w) => (
      <time dateTime={w.lastSeenAt} className="tabular-nums text-muted">
        {formatDateTime(w.lastSeenAt)}
      </time>
    ),
  },
];

const RUN_COLUMNS: Column<AutomationRun>[] = [
  {
    key: "startedAt",
    header: "Started",
    className: "w-[150px] whitespace-nowrap",
    cell: (r) => (
      <time dateTime={r.startedAt} className="tabular-nums text-muted">
        {formatDateTime(r.startedAt)}
      </time>
    ),
  },
  { key: "kind", header: "Step", className: "w-[150px] whitespace-nowrap font-semibold text-ink", cell: (r) => RUN_KIND_LABEL[r.kind] ?? r.kind },
  {
    key: "target",
    header: "Target",
    cell: (r) => {
      const target = [r.group, r.postId && `post ${r.postId}`, r.bot].filter(Boolean).join(" · ");
      return (
        <div className="min-w-0">
          <p className="text-ink">{target || "—"}</p>
          {r.message && <p className={`text-[13px] ${r.status === "failed" ? "text-danger" : "text-muted"}`}>{r.message}</p>}
        </div>
      );
    },
  },
  {
    key: "items",
    header: "Items",
    className: "w-[80px] whitespace-nowrap text-right",
    cell: (r) => <span className="tabular-nums text-muted">{r.status === "succeeded" ? r.items : "—"}</span>,
  },
  { key: "status", header: "Outcome", className: "w-[110px] whitespace-nowrap text-right", cell: (r) => <RunStatusBadge status={r.status} /> },
];

const ITEM_UNIT: Record<RunKind, string> = { crawl: "posts crawled", analyze: "posts analyzed", media: "images, videos" };
