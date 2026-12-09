"use client";

import { PlusIcon, TrashIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import type { VerifiedLink } from "@/types/post";
import { saveLinks } from "../../actions";
import { isoToDate, type LinkDraft } from "../../lib/form";
import { inputClass } from "../fields";

const EMPTY_ROW: LinkDraft = { title: "", publisher: "", url: "", date: "" };

/**
 * News articles that verified the incident ("Nguồn tham khảo", "news sources", on the public page). Rows are edited locally and saved
 * together; the parent remounts this editor (key) after a save so it starts again from the saved links.
 */
export function LinksEditor({ postId, links }: { postId: string; links: VerifiedLink[] }) {
  const initial = links.map((l) => ({ title: l.title, publisher: l.publisher, url: l.url, date: isoToDate(l.publishedAt) }));
  const [rows, setRows] = useState<LinkDraft[]>(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(rows) !== JSON.stringify(initial);

  const update = (i: number, patch: Partial<LinkDraft>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = () =>
    startTransition(async () => {
      const result = await saveLinks(postId, rows);
      setError(result.error);
      if (!result.error) toast("News sources saved");
    });

  return (
    <div className="mt-3">
      {rows.length === 0 ? (
        <p className="text-sm text-muted">No article has verified the incident yet.</p>
      ) : (
        <>
          <div
            aria-hidden
            className="hidden gap-2 pb-1.5 text-[13px] font-semibold text-muted md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_150px_36px]"
          >
            <span>Article title</span>
            <span>Publisher</span>
            <span>Address</span>
            <span>Published on</span>
          </div>
          <ol className="flex flex-col gap-3 md:gap-2">
            {rows.map((row, i) => (
              <li
                key={i}
                className="grid grid-cols-1 gap-2 border-b border-line pb-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_150px_36px] md:border-b-0 md:pb-0"
              >
                <input
                  aria-label={`Article title ${i + 1}`}
                  placeholder="Article title"
                  value={row.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                  className={`${inputClass} h-9`}
                />
                <input
                  aria-label={`Publisher ${i + 1}`}
                  placeholder="Publisher"
                  value={row.publisher}
                  onChange={(e) => update(i, { publisher: e.target.value })}
                  className={`${inputClass} h-9`}
                />
                <input
                  aria-label={`Article address ${i + 1}`}
                  placeholder="https://…"
                  type="url"
                  value={row.url}
                  onChange={(e) => update(i, { url: e.target.value })}
                  className={`${inputClass} h-9`}
                />
                <input
                  aria-label={`Article date ${i + 1}`}
                  type="date"
                  value={row.date}
                  onChange={(e) => update(i, { date: e.target.value })}
                  className={`${inputClass} h-9`}
                />
                <button
                  type="button"
                  onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                  aria-label={`Remove link ${i + 1}`}
                  className="grid size-9 place-items-center justify-self-end rounded-full text-muted transition hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <TrashIcon size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm text-danger">
          <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => setRows((rs) => [...rs, EMPTY_ROW])}>
          <PlusIcon size={14} weight="bold" aria-hidden /> Add link
        </Button>
        {dirty && (
          <>
            <Button variant="primary" onClick={save} disabled={pending}>
              {pending ? "Saving…" : "Save news sources"}
            </Button>
            <Button
              onClick={() => {
                setRows(initial);
                setError(undefined);
              }}
              disabled={pending}
            >
              Cancel
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
