"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { Button, buttonClass } from "@/components/ui/button";
import { ACTIVITY_KIND_LABEL, CRAWL_OUTCOME_LABEL, SYSTEM_ACTOR } from "@/lib/constants";
import { formatLogTime } from "@/lib/format";
import type { ActivityCategory, ActivityEntry, CrawlLogEntry, CrawlOutcome } from "@/types/admin";
import { loadActivityLog, loadCrawlLog } from "../../actions";
import { SelectBox } from "../fields";
import { describeActivity } from "./describe";

/** Which log a panel shows: the crawl log, or one group of the activity log. */
export type TraceSource = { kind: "crawl" } | { kind: "activity"; category: ActivityCategory };

/** What a log is narrowed to: a status ("" for all) and whole days in Vietnam time ("" for open). */
export interface TraceFilters {
  status: string;
  from: string;
  to: string;
}

const NO_FILTERS: TraceFilters = { status: "", from: "", to: "" };

/** One line of a trace: when, a short level (the outcome or what was done), the message. */
interface TraceLine {
  id: number;
  at: string;
  level: string;
  tone: "ok" | "warn" | "danger" | "muted";
  message: string;
  /** Something went wrong (a crawl that failed or was cut short): the whole line has a red background. */
  failed?: boolean;
}

const LEVEL_CLASS: Record<TraceLine["tone"], string> = {
  ok: "text-brand-dark",
  warn: "text-warn",
  danger: "text-danger",
  muted: "text-muted",
};

const CRAWL_TONE: Record<CrawlOutcome, TraceLine["tone"]> = { succeeded: "ok", running: "warn", failed: "danger", interrupted: "danger" };

/** The tone of what an action did: going public reads as good news, taking down or rejecting as bad. */
const KIND_TONE: Record<string, TraceLine["tone"]> = { published: "ok", done: "ok", rejected: "danger", removed: "danger" };

/** A crawl as one line: channel · bot · posts · duration, and why it failed. */
export function crawlLine(c: CrawlLogEntry): TraceLine {
  const parts = [c.channel?.name ?? "channel deleted", c.bot?.label ?? "no bot"];
  if (c.status === "succeeded") parts.push(`${c.found} read / ${c.new} new`);
  if (c.durationSeconds !== null) parts.push(`${c.durationSeconds}s`);
  if (c.message) parts.push(c.message);
  return {
    id: c.id,
    at: c.startedAt,
    level: CRAWL_OUTCOME_LABEL[c.status],
    tone: CRAWL_TONE[c.status],
    message: parts.join(" · "),
    failed: c.status === "failed" || c.status === "interrupted",
  };
}

/** An action as one line: what it did, then who did it, what exactly, and on what. */
export function activityLine(e: ActivityEntry): TraceLine {
  const subject = e.post ? e.post.title || `post deleted ${e.post.id}` : e.target;
  const what = subject ? `${describeActivity(e)} — ${subject}` : describeActivity(e);
  return {
    id: e.id,
    at: e.at,
    level: ACTIVITY_KIND_LABEL[e.category]?.[e.kind] ?? e.kind,
    tone: KIND_TONE[e.kind] ?? "muted",
    message: `${e.editor || SYSTEM_ACTOR} · ${what}`,
  };
}

/** The address of a log's CSV file under the filters it shows (see app/admin/(app)/monitor/export). */
export function exportHref(source: TraceSource, filters: TraceFilters): string {
  const params = new URLSearchParams({ log: source.kind === "crawl" ? "crawl" : source.category });
  if (filters.status) params.set("status", filters.status);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  return `/admin/monitor/export?${params}`;
}

/** The statuses a log can be filtered by. */
function statusOptions(source: TraceSource): [string, string][] {
  return Object.entries(source.kind === "crawl" ? CRAWL_OUTCOME_LABEL : ACTIVITY_KIND_LABEL[source.category]);
}

/**
 * One log of the Monitor as a trace in a box of fixed height: one truncated line per entry (click a line to read it
 * whole), newest first, loading the next LOG_PAGE_SIZE entries whenever the end of the box is scrolled into view.
 * Above it, a status and a date range (whole days, Vietnam time) narrow it; applying them starts the list again.
 */
export function LogPanel({ source, title }: { source: TraceSource; title: string }) {
  const id = useId();
  // What is set in the filter form, and what the list is showing
  const [draft, setDraft] = useState<TraceFilters>(NO_FILTERS);
  const [applied, setApplied] = useState<TraceFilters>(NO_FILTERS);
  const [rangeError, setRangeError] = useState<string>();
  const filtered = applied.status !== "" || applied.from !== "" || applied.to !== "";
  const unchanged = draft.status === applied.status && draft.from === applied.from && draft.to === applied.to;

  const apply = (next: TraceFilters) => {
    if (next.from && next.to && next.to < next.from) {
      setRangeError("The end date is before the start date");
      return;
    }
    setRangeError(undefined);
    setDraft(next);
    setApplied(next);
  };

  // px-3 like every control, so the browser's calendar icon sits 12px from the edge
  const dateInput = "h-8 rounded-lg border border-line-strong bg-white px-3 text-base text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15";

  return (
    <div className="border-y border-line">
      <form
        noValidate
        aria-label={`Filter ${title}`}
        onSubmit={(e) => {
          e.preventDefault();
          apply(draft);
        }}
        className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2 text-[13px] text-muted"
      >
        <label htmlFor={`${id}-status`}>Status</label>
        <SelectBox
          id={`${id}-status`}
          value={draft.status}
          onChange={(e) => setDraft({ ...draft, status: e.target.value })}
          className="h-8 w-44"
        >
          <option value="">All</option>
          {statusOptions(source).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectBox>
        <label className="flex items-center gap-1.5">
          From
          <input
            type="date"
            value={draft.from}
            max={draft.to || undefined}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            className={dateInput}
          />
        </label>
        <label className="flex items-center gap-1.5">
          To
          <input
            type="date"
            value={draft.to}
            min={draft.from || undefined}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            className={dateInput}
          />
        </label>
        <Button type="submit" size="sm" variant="secondary" disabled={unchanged}>
          Apply
        </Button>
        {(filtered || !unchanged) && (
          <Button type="button" size="sm" onClick={() => apply(NO_FILTERS)}>
            Clear
          </Button>
        )}
        {rangeError && (
          <span role="alert" className="text-danger">
            {rangeError}
          </span>
        )}
        {/* The file follows the filters the list shows (Apply first), not the ones still being edited */}
        <a
          href={exportHref(source, applied)}
          download
          title={filtered ? "The entries matching the filters, as a CSV file" : "The whole log, as a CSV file"}
          className={buttonClass("secondary", "ml-auto", "sm")}
        >
          <DownloadSimpleIcon size={14} aria-hidden /> Export CSV
        </a>
      </form>
      {/* New filters are a new list: the key starts the loading again from the newest entry */}
      <TraceList key={`${applied.status}|${applied.from}|${applied.to}`} source={source} filters={applied} filtered={filtered} title={title} />
    </div>
  );
}

/** The lines of one log under its filters, loaded page by page as the end of the box comes into view. */
function TraceList({ source, filters, filtered, title }: { source: TraceSource; filters: TraceFilters; filtered: boolean; title: string }) {
  const [lines, setLines] = useState<TraceLine[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [expanded, setExpanded] = useState<number | null>(null);
  // Set when the backend answered an earlier page than asked: the log has nothing more
  const [reachedEnd, setReachedEnd] = useState(false);
  const box = useRef<HTMLOListElement>(null);
  const sentinel = useRef<HTMLLIElement>(null);
  const done = reachedEnd || (total !== null && lines.length >= total);

  // Paging state read by the observer's callback: refs, so a callback from an earlier render never asks twice
  const busy = useRef(false);
  const nextPage = useRef(1);
  const finished = useRef(false);
  const seen = useRef(new Set<number>());

  const loadNext = useCallback(async () => {
    if (busy.current || finished.current || error) return;
    busy.current = true;
    const page = nextPage.current;
    const dates = { from: filters.from || undefined, to: filters.to || undefined };
    const status = filters.status || undefined;
    const result =
      source.kind === "crawl"
        ? await loadCrawlLog({ status: status as CrawlOutcome | undefined, ...dates }, page)
        : await loadActivityLog(source.category, page, { ...dates, status });
    busy.current = false;
    if (!result || ("error" in result && result.error)) {
      setError((result && "error" in result && result.error) || "Could not load the log");
      return;
    }
    if (!("items" in result) || !result.items) return;
    const all = source.kind === "crawl" ? (result.items as CrawlLogEntry[]).map(crawlLine) : (result.items as ActivityEntry[]).map(activityLine);
    // Offsets shift when new entries arrive meanwhile: keep each entry once
    const fresh = all.filter((l) => !seen.current.has(l.id));
    fresh.forEach((l) => seen.current.add(l.id));
    setLines((prev) => [...prev, ...fresh]);
    setTotal(result.total ?? 0);
    nextPage.current = page + 1;
    // Past the end the backend answers its last page again
    if (result.page !== page || all.length === 0 || seen.current.size >= (result.total ?? 0)) {
      finished.current = true;
      setReachedEnd(true);
    }
  }, [error, source, filters.status, filters.from, filters.to]);

  // First page at once; then whenever the end of the box is scrolled into view, until the log ends
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadNext();
      },
      { root: box.current },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // Observing again after each load reports the end again if it is still in view (a short log fills no box)
  }, [loadNext, lines.length]);

  return (
    <>
      <p aria-live="polite" className="border-b border-line px-4 py-1.5 text-right text-[12px] tabular-nums text-muted">
        {total === null ? "Loading…" : `${lines.length}/${total} entries${filtered ? " matching the filters" : ""}`}
      </p>
      <ol ref={box} aria-label={title} className="h-[420px] overflow-y-auto bg-surface/40 py-1 font-mono text-[12px] leading-5">
        {lines.map((l) => {
          const open = expanded === l.id;
          return (
            <li key={l.id} className={l.failed ? "bg-danger-soft" : undefined}>
              <button
                type="button"
                onClick={() => setExpanded(open ? null : l.id)}
                aria-expanded={open}
                title={open ? undefined : l.message}
                className={`flex w-full gap-3 px-4 py-0.5 text-left focus-visible:outline-none ${
                  l.failed ? "hover:bg-danger/10 focus-visible:bg-danger/10" : "hover:bg-white focus-visible:bg-white"
                }`}
              >
                <time dateTime={l.at} className="shrink-0 tabular-nums text-faint">
                  {formatLogTime(l.at)}
                </time>
                <span className={`w-28 shrink-0 truncate font-semibold ${LEVEL_CLASS[l.tone]}`}>{l.level}</span>
                <span className={`min-w-0 flex-1 text-ink ${open ? "whitespace-pre-wrap break-words" : "truncate"}`}>{l.message}</span>
              </button>
            </li>
          );
        })}
        <li ref={sentinel} className="px-4 py-2 text-muted">
          {error ? (
            <span className="text-danger">
              {error}{" "}
              <button type="button" onClick={() => setError(undefined)} className="font-semibold underline">
                Try again
              </button>
            </span>
          ) : done ? (
            lines.length === 0 ? (
              filtered ? "No log entries match the filters." : "No log entries yet."
            ) : (
              `— End of log (${lines.length} entries) —`
            )
          ) : (
            "Loading…"
          )}
        </li>
      </ol>
    </>
  );
}
