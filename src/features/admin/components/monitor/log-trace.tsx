"use client";

import { ListIcon, XIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { CRAWL_OUTCOME_LABEL, SYSTEM_ACTOR } from "@/lib/constants";
import { formatLogTime } from "@/lib/format";
import type { ActivityCategory, ActivityEntry, CrawlLogEntry, CrawlOutcome } from "@/types/admin";
import type { LogDateRange } from "@/server/admin-api";
import { loadActivityLog, loadCrawlLog } from "../../actions";
import { describeActivity } from "./describe";

/** Which log the trace shows: the crawl log (with its filters) or one group of the activity log. */
export type TraceSource =
  | { kind: "crawl"; status?: CrawlOutcome; group?: string }
  | { kind: "activity"; category: ActivityCategory };

/** One line of a trace: when, a short level (outcome or actor), the message. */
interface TraceLine {
  id: number;
  at: string;
  level: string;
  tone: "ok" | "warn" | "danger" | "muted";
  message: string;
}

const LEVEL_CLASS: Record<TraceLine["tone"], string> = {
  ok: "text-brand-dark",
  warn: "text-warn",
  danger: "text-danger",
  muted: "text-muted",
};

const CRAWL_TONE: Record<CrawlOutcome, TraceLine["tone"]> = { succeeded: "ok", running: "warn", failed: "danger", interrupted: "danger" };

/** A crawl as one line: channel · bot · posts · duration, and why it failed. */
export function crawlLine(c: CrawlLogEntry): TraceLine {
  const parts = [c.channel?.name ?? "channel deleted", c.bot?.label ?? "no bot"];
  if (c.status === "succeeded") parts.push(`${c.found} read / ${c.new} new`);
  if (c.durationSeconds !== null) parts.push(`${c.durationSeconds}s`);
  if (c.message) parts.push(c.message);
  return { id: c.id, at: c.startedAt, level: CRAWL_OUTCOME_LABEL[c.status], tone: CRAWL_TONE[c.status], message: parts.join(" · ") };
}

/** An action as one line: what was done, and on what. */
export function activityLine(e: ActivityEntry): TraceLine {
  const subject = e.post ? e.post.title || `post deleted ${e.post.id}` : e.target;
  return {
    id: e.id,
    at: e.at,
    level: e.editor || SYSTEM_ACTOR,
    tone: e.editor ? "muted" : "warn",
    message: subject ? `${describeActivity(e)} — ${subject}` : describeActivity(e),
  };
}

/**
 * "View all logs": the whole log in a modal, as a trace — one truncated line per entry (click a line to read it
 * whole), newest first, loading the next LOG_PAGE_SIZE entries whenever the end of the list comes into view. A date
 * range (whole days, Vietnam time) narrows it; applying one starts the list again.
 */
export function LogTraceButton({ source, total, title }: { source: TraceSource; total: number; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)} disabled={total === 0}>
        <ListIcon size={14} aria-hidden /> View all logs ({total})
      </Button>
      {open && <LogTraceModal source={source} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

function LogTraceModal({ source, title, onClose }: { source: TraceSource; title: string; onClose: () => void }) {
  // What is typed in the date inputs, and the range the list is showing
  const [draft, setDraft] = useState<Required<LogDateRange>>({ from: "", to: "" });
  const [range, setRange] = useState<Required<LogDateRange>>({ from: "", to: "" });
  const [rangeError, setRangeError] = useState<string>();
  const closeRef = useRef<HTMLButtonElement>(null);
  const filtered = range.from !== "" || range.to !== "";

  const apply = (next: Required<LogDateRange>) => {
    if (next.from && next.to && next.to < next.from) {
      setRangeError("The end date is before the start date");
      return;
    }
    setRangeError(undefined);
    setDraft(next);
    setRange(next);
  };

  // Esc closes; focus starts on the close button; the page behind does not scroll
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // px-3 like every control, so the browser's calendar icon sits 12px from the edge
  const dateInput = "h-8 rounded-lg border border-line-strong bg-white px-3 text-[13px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15";

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label={`All logs: ${title}`} className="flex h-[80vh] w-full max-w-5xl flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <h2 className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <XIcon size={18} />
          </button>
        </div>
        <form
          noValidate
          aria-label="Filter by date"
          onSubmit={(e) => {
            e.preventDefault();
            apply(draft);
          }}
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2 text-[13px] text-muted"
        >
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
          <Button type="submit" size="sm" variant="secondary" disabled={draft.from === range.from && draft.to === range.to}>
            Apply
          </Button>
          {(filtered || draft.from || draft.to) && (
            <Button type="button" size="sm" onClick={() => apply({ from: "", to: "" })}>
              Clear dates
            </Button>
          )}
          {rangeError && (
            <span role="alert" className="text-danger">
              {rangeError}
            </span>
          )}
        </form>
        {/* A new range is a new list: the key starts the loading again from the newest entry */}
        <TraceList key={`${range.from}|${range.to}`} source={source} range={range} filtered={filtered} />
      </div>
    </div>,
    document.body,
  );
}

/** The lines of one log within a date range, loaded page by page as the end of the list comes into view. */
function TraceList({ source, range, filtered }: { source: TraceSource; range: Required<LogDateRange>; filtered: boolean }) {
  const [lines, setLines] = useState<TraceLine[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [expanded, setExpanded] = useState<number | null>(null);
  // Set when the backend answered an earlier page than asked: the log has nothing more
  const [reachedEnd, setReachedEnd] = useState(false);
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
    const dates: LogDateRange = { from: range.from || undefined, to: range.to || undefined };
    const result =
      source.kind === "crawl"
        ? await loadCrawlLog({ status: source.status, group: source.group, ...dates }, page)
        : await loadActivityLog(source.category, page, dates);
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
  }, [error, source, range.from, range.to]);

  // First page on open; then whenever the end of the list is visible, until the log ends
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadNext();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // Observing again after each load reports the end again if it is still in view (a short log fills no screen)
  }, [loadNext, lines.length]);

  return (
    <>
      <p aria-live="polite" className="border-b border-line px-4 py-1.5 text-right text-[12px] tabular-nums text-muted">
        {total === null ? "Loading…" : `${lines.length}/${total} entries${filtered ? " in this date range" : ""}`}
      </p>
      <ol aria-label="Log" className="min-h-0 flex-1 overflow-y-auto bg-surface/40 py-1 font-mono text-[12px] leading-5">
        {lines.map((l) => {
          const open = expanded === l.id;
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setExpanded(open ? null : l.id)}
                aria-expanded={open}
                title={open ? undefined : l.message}
                className="flex w-full gap-3 px-4 py-0.5 text-left hover:bg-white focus-visible:bg-white focus-visible:outline-none"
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
              filtered ? "No log entries in this date range." : "No log entries yet."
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
