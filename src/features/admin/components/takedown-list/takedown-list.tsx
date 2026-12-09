"use client";

import { ArrowUpRightIcon, GavelIcon, HandPalmIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { State } from "@/components/ui/state";
import { toast } from "@/components/ui/toast";
import {
  ADMIN_STATE_LABEL,
  TAKEDOWN_RELATION_ADMIN_LABEL,
  TAKEDOWN_RETENTION_DAYS,
  TAKEDOWN_STATUS_LABEL,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type {
  TakedownList,
  TakedownRequest,
  TakedownStatus,
} from "@/types/admin";
import { setTakedownStatus } from "../../actions";
import { inputClass } from "../fields";
import { PostStateActions } from "../post-state-actions";

const STATUSES = Object.keys(TAKEDOWN_STATUS_LABEL) as TakedownStatus[];

/** URL of a status tab; the open requests are the default. */
export const takedownsHref = (status: TakedownStatus) =>
  status === "open" ? "/admin/takedowns" : `/admin/takedowns?status=${status}`;

/**
 * Requests to take a post down, by status. An editor reads the reason, takes the post down from the row (the ordinary
 * "Deny", with its confirmation) when it is justified, then marks the request handled or dismissed with a note.
 */
export function TakedownListView({
  data,
  status,
}: {
  data: TakedownList;
  status: TakedownStatus;
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <nav
        aria-label="Request status"
        className="mt-5 border-b border-line"
      >
        <ul className="-mb-px flex gap-6 overflow-x-auto">
          {STATUSES.map((value) => {
            const active = value === status;
            return (
              <li key={value} className="shrink-0">
                <Link
                  href={takedownsHref(value)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 border-b-2 py-2.5 text-[15px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand ${
                    active
                      ? "border-brand font-semibold text-ink"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {TAKEDOWN_STATUS_LABEL[value]}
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
      {status !== "open" && (
        <p className="mt-2 text-[13px] text-muted">
          Handled requests are deleted after {TAKEDOWN_RETENTION_DAYS} days.
        </p>
      )}
      <DataTable
        label="Revoke requests"
        columns={columns(open, setOpen)}
        rows={data.items}
        rowKey={(r) => r.id}
        expanded={(r) =>
          open === r.id && <Decision request={r} onDone={() => setOpen(null)} />
        }
        empty={
          <State
            icon={<HandPalmIcon size={28} className="text-muted" />}
            title={
              status === "open"
                ? "No open requests"
                : "No requests yet"
            }
            text="People named in a post send requests from the public post page."
          />
        }
        minWidth={1100}
        cards
      />
    </>
  );
}

const titleId = (r: TakedownRequest) => `takedown-${r.id}`;

function columns(
  open: number | null,
  setOpen: (id: number | null) => void,
): Column<TakedownRequest>[] {
  return [
    {
      key: "index",
      header: "#",
      className: "w-[40px] tabular-nums text-muted",
      card: "none",
      cell: (_r, i) => i + 1,
    },
    {
      key: "post",
      header: "Post",
      className: "min-w-[220px]",
      card: "title",
      cell: (r) => (
        <div className="max-w-[320px]">
          {r.postId ? (
            <Link
              id={titleId(r)}
              href={`/admin/posts/${r.postId}`}
              className="line-clamp-2 font-semibold text-ink hover:text-brand-dark hover:underline"
            >
              {r.postTitle}
            </Link>
          ) : (
            <p id={titleId(r)} className="line-clamp-2 font-semibold text-ink">
              {r.postTitle}
            </p>
          )}
          <p className="mt-0.5 text-[13px] text-muted">
            {r.postState ? ADMIN_STATE_LABEL[r.postState] : "Post deleted"}
          </p>
        </div>
      ),
    },
    {
      key: "requester",
      header: "Requester",
      className: "w-[220px]",
      cell: (r) => (
        <div>
          <p className="text-ink">{r.name}</p>
          <p className="text-[13px] text-muted [overflow-wrap:anywhere]">
            {r.contact}
          </p>
          <p className="text-[13px] text-muted">
            {TAKEDOWN_RELATION_ADMIN_LABEL[r.relation]}
          </p>
        </div>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      className: "min-w-[240px]",
      card: "body",
      cell: (r) => (
        <p className="max-w-[360px] whitespace-pre-line text-ink [overflow-wrap:anywhere]">
          {r.reason}
        </p>
      ),
    },
    {
      key: "createdAt",
      header: "Sent",
      className: "w-[140px] whitespace-nowrap",
      card: "meta",
      cell: (r) => (
        <time dateTime={r.createdAt} className="tabular-nums text-muted">
          {formatDateTime(r.createdAt)}
        </time>
      ),
    },
    {
      key: "status",
      header: "Handling",
      className: "w-[180px]",
      // On a card only the status shows beside the title; who handled it is under "More details"
      card: "badge",
      cell: (r) =>
        r.status === "open" ? (
          <span className="text-[13px] font-semibold text-warn">
            {TAKEDOWN_STATUS_LABEL.open}
          </span>
        ) : (
          <div className="text-[13px] text-muted">
            <p className="font-semibold text-ink">
              {TAKEDOWN_STATUS_LABEL[r.status]}
            </p>
            <div className="max-md:hidden">
              <HandledBy request={r} />
            </div>
          </div>
        ),
    },
    {
      // Phones only: who handled the request, under the card's "More details"
      key: "handled",
      header: "Handled",
      className: "md:hidden",
      cell: (r) => (r.status === "open" ? null : <HandledBy request={r} />),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-[110px] text-right",
      card: "actions",
      // Icon only: its name is its tooltip and its label for screen readers
      cell: (r) =>
        open !== r.id && (
          <IconButton
            label={r.status === "open" ? "Handle" : "Edit"}
            icon={r.status === "open" ? <GavelIcon size={16} aria-hidden /> : <PencilSimpleIcon size={16} aria-hidden />}
            aria-describedby={titleId(r)}
            onClick={() => setOpen(r.id)}
          />
        ),
    },
  ];
}

/** Who handled a request, when, and their note. */
function HandledBy({ request: r }: { request: TakedownRequest }) {
  return (
    <>
      <p>
        {r.handledBy}
        {r.handledAt && `, ${formatDateTime(r.handledAt)}`}
      </p>
      {r.note && <p className="mt-0.5 text-ink [overflow-wrap:anywhere]">“{r.note}”</p>}
    </>
  );
}

/** Inline decision on one request: take the post down if it is still public, then record the outcome with a note. */
function Decision({
  request,
  onDone,
}: {
  request: TakedownRequest;
  onDone: () => void;
}) {
  const [note, setNote] = useState(request.note);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const decide = (status: TakedownStatus) =>
    start(async () => {
      setError(undefined);
      const result = await setTakedownStatus(request.id, status, note);
      if (result.error) {
        setError(result.error);
        return;
      }
      toast(
        status === "open"
          ? "Request reopened"
          : `Request moved to “${TAKEDOWN_STATUS_LABEL[status]}”`,
      );
      onDone();
    });

  return (
    <div className="max-w-[760px] py-4">
      {request.postState === "published" && request.postId && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">The post is public.</span>
          <PostStateActions
            id={request.postId}
            state="published"
            describedBy={titleId(request)}
          />
          <Link
            href={`/posts/${request.postId}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-dark hover:underline"
          >
            View public page{" "}
            <ArrowUpRightIcon size={12} weight="bold" aria-hidden />
          </Link>
        </div>
      )}
      <label
        htmlFor={`takedown-note-${request.id}`}
        className="text-sm font-medium text-ink"
      >
        Note (optional)
      </label>
      <textarea
        id={`takedown-note-${request.id}`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={1000}
        className={`${inputClass} mt-1 py-2`}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {request.status !== "done" && (
          <Button
            variant="primary"
            disabled={pending}
            onClick={() => decide("done")}
          >
            Done
          </Button>
        )}
        {request.status !== "dismissed" && (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => decide("dismissed")}
          >
            Dismiss
          </Button>
        )}
        {request.status !== "open" && (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => decide("open")}
          >
            Reopen
          </Button>
        )}
        <Button variant="secondary" disabled={pending} onClick={onDone}>
          Close
        </Button>
      </div>
    </div>
  );
}
