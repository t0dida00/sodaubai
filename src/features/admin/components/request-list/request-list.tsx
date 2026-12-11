"use client";

import { ArrowCounterClockwiseIcon, ArrowUpRightIcon, MagnifyingGlassIcon, MegaphoneIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { State } from "@/components/ui/state";
import { toast } from "@/components/ui/toast";
import {
  POST_REQUEST_ACTION_LABEL,
  POST_REQUEST_DONE_LABEL,
  POST_REQUEST_PATIENCE_HOURS,
  POST_REQUEST_RETENTION_DAYS,
  POST_REQUEST_STATUS_LABEL,
  SYSTEM_ACTOR,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { BotAccount, PostRequest, PostRequestList, PostRequestStatus } from "@/types/admin";
import { checkPostRequest, checkPostRequests, decidePostRequests } from "../../actions";
import { sourceName } from "../../lib/source";
import { BotPicker } from "./bot-picker";

const STATUSES = Object.keys(POST_REQUEST_STATUS_LABEL) as PostRequestStatus[];

/** The changes each status offers in the list: an open request is dismissed; a handled one can be opened again. */
const NEXT: Record<PostRequestStatus, PostRequestStatus[]> = { open: ["dismissed"], done: ["open"], dismissed: ["open"] };

const CHECKBOX = "size-4 cursor-pointer accent-brand align-middle focus-visible:outline-2 focus-visible:outline-brand";

/** URL of a status tab and page; the open requests and page 1 are the defaults. */
export function requestsHref(status: PostRequestStatus, page = 1) {
  const params = new URLSearchParams();
  if (status !== "open") params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/requests?${query}` : "/admin/requests";
}

/** A mailto: link to exactly this address: "?", "&" or "=" in it cannot add a subject, cc or body to the draft. */
export const mailto = (email: string) => `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}`;

/** Whether a suggested link is a plain web address (never javascript:, data: or the like). */
export function isWebAddress(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** How often the list is reloaded while a link is being read in the background. */
export const CHECK_POLL_MS = 3000;

/**
 * Whether reading this link needs the account an editor picked. A Facebook post does: it is visible to some
 * accounts and not others (a closed group, a blocked profile), so only a person can say which session opens it.
 * A Threads post does not — any active account reads a public post the same way. The backend decides the same
 * way (`crawler.Service.NeedsBot`); this only decides whether to ask before sending.
 */
export function needsBot(url: string) {
  return sourceName(url) === "Facebook";
}

const linkId = (r: PostRequest) => `request-${r.id}`;
const plural = (n: number) => `${n} request${n === 1 ? "" : "s"}`;

/** Header checkbox: ticks or clears every request on the page; half-ticked when only some are chosen. */
function SelectAll({ checked, some, onChange }: { checked: boolean; some: boolean; onChange: (on: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some && !checked;
  }, [some, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label="Select every request on this page"
      className={CHECKBOX}
    />
  );
}

/**
 * Posts suggested by the public ("Đề xuất vụ việc"), by status tab and page. Like the posts list, each row has a
 * checkbox and the bar above the table acts on the chosen requests at once (dismiss, open again). Each open row has
 * "Check" (not built yet: it only says so) and "Dismiss". The source is the link's platform (Facebook, Threads,
 * Instagram…; `sourceName`), or its site's host.
 */
export function RequestListView({
  data,
  status,
  bots = [],
}: {
  data: PostRequestList;
  status: PostRequestStatus;
  bots?: BotAccount[];
}) {
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  // While a link is being read in the background, reload the list so the row follows it and
  // shows what the read ended with, the way the channels page follows a crawl.
  const router = useRouter();
  const reading = data.items.some((r) => r.checkState !== "");
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => router.refresh(), CHECK_POLL_MS);
    return () => clearInterval(timer);
  }, [reading, router]);

  // Requests that left the page (changed, or another page was opened) are no longer chosen
  const rows = data.items;
  const selected = rows.filter((r) => chosen.has(r.id)).map((r) => r.id);
  const count = selected.length;
  const toggle = (id: number, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    setChosen(next);
  };

  // "Check": asks for the link to be read. It returns at once — a worker opens the post in the background
  // (about half a minute) and the row shows how it is going, the way a channel's row shows a crawl.
  // Which dialog is open, if any: one request to read, or "Check all".
  const [picking, setPicking] = useState<PostRequest | "all">();

  const check = (r: PostRequest, botId = 0) =>
    start(async () => {
      setError(undefined);
      const result = await checkPostRequest(r.id, botId);
      setError(result.error);
      if (!result.error) toast("Reading the post…");
    });

  // "Check all": queues every open request nobody has read, over every page. The worker reads them
  // one after another, so this only says how many are waiting.
  const checkAll = (botId = 0) =>
    start(async () => {
      setError(undefined);
      const result = await checkPostRequests(botId);
      setError(result.error);
      // The count is what was queued, not what will be read: a link in a shape the parser
      // refuses fails seconds later, and that row shows its own reason.
      if (result.queued === 0) toast("Nothing left to read");
      else if (result.queued !== undefined) toast(`Reading ${plural(result.queued)}…`);
    });

  // A Facebook post is visible to some accounts and not others, so the editor says which
  // session should open it; a Threads post reads the same for any account, so none is asked for.
  const press = (r: PostRequest) => (needsBot(r.url) ? setPicking(r) : check(r));

  const decide = (ids: number[], to: PostRequestStatus) =>
    start(async () => {
      setError(undefined);
      const result = await decidePostRequests(ids, to);
      setError(result.error);
      if (result.done) {
        toast(`${POST_REQUEST_DONE_LABEL[to]}: ${plural(result.done)}`);
        setChosen(new Set());
      }
    });

  const offset = (data.page - 1) * data.pageSize;
  const columns: Column<PostRequest>[] = [
    {
      key: "select",
      header: (
        <SelectAll checked={rows.length > 0 && count === rows.length} some={count > 0} onChange={(on) => setChosen(new Set(on ? rows.map((r) => r.id) : []))} />
      ),
      className: "w-[28px]",
      card: "lead",
      cell: (r) => (
        <input
          type="checkbox"
          checked={chosen.has(r.id)}
          onChange={(e) => toggle(r.id, e.target.checked)}
          aria-label="Select request"
          aria-describedby={linkId(r)}
          className={`mt-0.5 ${CHECKBOX}`}
        />
      ),
    },
    { key: "n", header: "#", className: "w-[40px] tabular-nums text-muted", card: "none", cell: (r) => offset + rows.indexOf(r) + 1 },
    {
      key: "link",
      header: "Link",
      card: "title",
      className: "w-[260px] max-w-[260px] max-md:max-w-none",
      // Only an http(s) address is a link (the backend accepts nothing else; this guards against anything stored before)
      cell: (r) =>
        isWebAddress(r.url) ? (
          <a
            id={linkId(r)}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            title={r.url}
            className="flex max-w-[260px] items-center gap-1 font-medium text-ink hover:text-brand-dark hover:underline max-md:max-w-full"
          >
            <span className="truncate">{r.url}</span>
            <ArrowUpRightIcon size={12} aria-hidden className="shrink-0" />
          </a>
        ) : (
          <span id={linkId(r)} title={r.url} className="block max-w-[260px] truncate text-muted">
            {r.url}
          </span>
        ),
    },
    {
      key: "source",
      header: "Source",
      card: "badge",
      className: "w-[140px] text-ink",
      cell: (r) => sourceName(r.url) ?? <span className="text-faint">—</span>,
    },
    {
      key: "note",
      header: "Note",
      card: "body",
      cell: (r) =>
        r.note ? (
          <p className="line-clamp-3 whitespace-pre-line text-ink">{r.note}</p>
        ) : (
          <span data-blank className="text-faint">
            —
          </span>
        ),
    },
    {
      key: "from",
      header: "From",
      className: "w-[170px]",
      cell: (r) =>
        r.name || r.email ? (
          <div className="min-w-0">
            {r.name && <p className="truncate text-ink">{r.name}</p>}
            {r.email && (
              <a href={mailto(r.email)} className="block truncate text-[13px] text-muted hover:text-brand-dark hover:underline">
                {r.email}
              </a>
            )}
          </div>
        ) : (
          <span className="text-faint">Anonymous</span>
        ),
    },
    {
      key: "date",
      header: "Date",
      card: "meta",
      className: "w-[150px] whitespace-nowrap text-muted",
      cell: (r) => (
        <>
          <p>{formatDateTime(r.createdAt)}</p>
          {r.handledAt && (
            <p className="text-[13px]">
              {POST_REQUEST_STATUS_LABEL[r.status]} {formatDateTime(r.handledAt)} · {r.handledBy || SYSTEM_ACTOR}
            </p>
          )}
          {r.expiresAt && <p className="text-[13px] text-warn">Auto-dismissed at {formatDateTime(r.expiresAt)}</p>}
          {/* How the background read is going, and what it ended with */}
          {r.checkState !== "" && (
            <p role="status" className="text-[13px] text-ink">
              {r.checkState === "running" ? "Reading the post…" : "Waiting to read…"}
            </p>
          )}
          {r.checkState === "" && r.checkError !== "" && <p className="text-[13px] text-danger">{r.checkError}</p>}
          {r.checkState === "" && r.postId !== "" && (
            <Link href={`/admin/posts/${r.postId}`} className="text-[13px] text-brand hover:underline">
              Open the draft
            </Link>
          )}
        </>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      card: "actions",
      className: "w-[1%] whitespace-nowrap text-right",
      cell: (r) => (
        /* Icons only: each one's name is its tooltip and its label for screen readers */
        <div className="flex justify-end gap-2">
          {r.status === "open" && r.checkState === "" && (
            <IconButton
              label="Check"
              icon={<MagnifyingGlassIcon size={16} aria-hidden />}
              aria-describedby={linkId(r)}
              disabled={pending}
              onClick={() => press(r)}
            />
          )}
          {NEXT[r.status].map((to) => (
            <IconButton
              key={to}
              label={POST_REQUEST_ACTION_LABEL[to]}
              icon={to === "dismissed" ? <XIcon size={16} aria-hidden /> : <ArrowCounterClockwiseIcon size={16} aria-hidden />}
              variant={to === "dismissed" ? "danger" : "secondary"}
              disabled={pending}
              aria-describedby={linkId(r)}
              onClick={() => decide([r.id], to)}
            />
          ))}
        </div>
      ),
    },
  ];

  return (
    <>
      {picking !== undefined && (
        <BotPicker
          bots={bots}
          title={picking === "all" ? "Read every open request" : "Read this post"}
          description={
            picking === "all"
              ? "Every open request nobody has read is read with this account. A post is visible to some accounts and not others."
              : "A Facebook post is visible to some accounts and not others, so choose the one that can see it."
          }
          onClose={() => setPicking(undefined)}
          onPick={(botId) => {
            const target = picking;
            setPicking(undefined);
            if (target === "all") checkAll(botId);
            else if (target) check(target, botId);
          }}
        />
      )}
      <nav aria-label="Request status" className="mt-5 border-b border-line">
        <ul className="-mb-px flex gap-6 overflow-x-auto">
          {STATUSES.map((value) => {
            const active = value === status;
            return (
              <li key={value} className="shrink-0">
                <Link
                  href={requestsHref(value)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[15px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand ${
                    active ? "border-brand font-semibold text-ink" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {POST_REQUEST_STATUS_LABEL[value]}
                  <span
                    className={`min-w-6 rounded-full px-1.5 text-center text-xs font-semibold tabular-nums leading-5 ${
                      active ? "bg-ink text-white" : "bg-surface text-muted"
                    }`}
                  >
                    {data.counts[value] ?? 0}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-2 text-[13px] text-muted">
        {status === "open"
          ? `A request nobody handles is dismissed automatically ${POST_REQUEST_PATIENCE_HOURS} hours after it was sent.`
          : `Handled requests are deleted after ${POST_REQUEST_RETENTION_DAYS} days.`}
      </p>

      {rows.length === 0 ? (
        <State
          icon={<MegaphoneIcon size={28} aria-hidden />}
          title={status === "open" ? "No open requests" : `No ${POST_REQUEST_STATUS_LABEL[status].toLowerCase()} requests`}
          text={status === "open" ? "Posts suggested from the public site with “Đề xuất vụ việc” show up here." : "Requests show up here once they are handled."}
        />
      ) : (
        <>
          <div role="group" aria-label="Bulk actions" className="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2">
            {/* Reads every open request nobody has read yet, however many pages they are spread over */}
            {status === "open" && data.checkable > 0 && (
              <Button size="sm" variant="secondary" disabled={pending} onClick={() => setPicking("all")}>
                {`Check all (${data.checkable})`}
              </Button>
            )}
            {count === 0 ? (
              <p className="text-sm text-muted">Select requests to act on them together</p>
            ) : (
              <>
                <p aria-live="polite" className="mr-1 text-sm font-semibold text-ink">
                  {count} selected
                </p>
                {NEXT[status].map((to) => (
                  <Button key={to} size="sm" variant={to === "dismissed" ? "danger" : "secondary"} disabled={pending} onClick={() => decide(selected, to)}>
                    {pending ? "Working…" : `${POST_REQUEST_ACTION_LABEL[to]} (${count})`}
                  </Button>
                ))}
                <Button size="sm" disabled={pending} onClick={() => setChosen(new Set())}>
                  Clear selection
                </Button>
              </>
            )}
            {error && (
              <p role="alert" className="w-full text-[13px] text-danger sm:ml-auto sm:w-auto">
                {error}
              </p>
            )}
          </div>
          <DataTable label="Suggested posts" columns={columns} rows={rows} rowKey={(r) => r.id} minWidth={1100} cards />
          <div className="mt-4">
            <Pagination
              lang="en"
              page={data.page}
              count={Math.max(1, Math.ceil(data.total / data.pageSize))}
              from={offset + 1}
              to={offset + rows.length}
              href={(n) => requestsHref(status, n)}
            />
          </div>
        </>
      )}
    </>
  );
}
