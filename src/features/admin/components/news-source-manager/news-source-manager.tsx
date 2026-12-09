"use client";

import { ArrowUpRightIcon, NewspaperIcon, PauseIcon, PencilSimpleIcon, PlayIcon, PlusIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { startTransition, useActionState, useState, useTransition, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { toast, withToast } from "@/components/ui/toast";
import { DataTable, type Column } from "@/components/ui/data-table";
import { State } from "@/components/ui/state";
import type { NewsSource, NewsSourceInput } from "@/types/admin";
import { saveNewsSource, setNewsSourceActive, type ActionState } from "../../actions";
import { Field, inputClass } from "../fields";
import { Pill } from "../marks";
import { NewsSourceCsv } from "./news-source-csv";

/**
 * News sites the AI searches for reputable articles about an incident: add one, edit one in place,
 * pause or resume it. A paused site is no longer searched; links already found stay.
 */
export function NewsSourceManager({ sources }: { sources: NewsSource[] }) {
  // "new", a source id, or null: only one form is open at a time
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-sm text-muted">
          {sources.filter((s) => s.active).length} in use · {sources.length} sites
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <NewsSourceCsv count={sources.length} />
          {editing !== "new" && (
            <Button variant="primary" onClick={() => setEditing("new")}>
              <PlusIcon size={16} weight="bold" aria-hidden /> Add news site
            </Button>
          )}
        </div>
      </div>

      {editing === "new" && (
        <div className="border-b border-line py-5">
          <h3 className="text-[17px] font-bold text-ink">Add news site</h3>
          <NewsSourceForm onDone={close} />
        </div>
      )}

      <DataTable
        label="News sites"
        columns={columns(editing, setEditing)}
        rows={sources}
        rowKey={(s) => String(s.id)}
        expanded={(s) => editing === s.id && <NewsSourceForm key={JSON.stringify(s)} source={s} onDone={close} />}
        empty={
          editing !== "new" && (
            <State
              icon={<NewspaperIcon size={28} className="text-muted" />}
              title="No news sites yet"
              text="Add a reputable news site so the AI can look for articles verifying each incident."
            />
          )
        }
        minWidth={720}
      />
    </>
  );
}

const toInput = (s: NewsSource, active = s.active): NewsSourceInput => ({ name: s.name, domain: s.domain, active });

function columns(editing: number | "new" | null, setEditing: (id: number) => void): Column<NewsSource>[] {
  return [
    {
      key: "index",
      header: "#",
      className: "w-[40px] tabular-nums text-muted",
      cell: (_s, i) => i + 1,
    },
    {
      key: "name",
      header: "Site",
      cell: (s) => (
        <>
          <a
            id={`news-source-${s.id}`}
            href={`https://${s.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded font-semibold text-ink underline-offset-[3px] hover:text-brand-dark hover:underline focus-visible:outline-2 focus-visible:outline-brand"
          >
            {s.name}
            <ArrowUpRightIcon size={12} weight="bold" aria-hidden className="text-faint" />
          </a>
          <p className="mt-0.5 text-[13px] text-muted">{s.domain}</p>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      className: "w-[130px] whitespace-nowrap",
      cell: (s) => (s.active ? <Pill tone="ok">In use</Pill> : <Pill tone="neutral">Paused</Pill>),
    },
    {
      key: "links",
      header: "Articles",
      className: "w-[130px] whitespace-nowrap",
      cell: (s) => <span className="tabular-nums">{s.links}</span>,
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-[190px] text-right",
      cell: (s) => <SourceActions source={s} editing={editing === s.id} onEdit={() => setEditing(s.id)} />,
    },
  ];
}

function SourceActions({ source: s, editing, onEdit }: { source: NewsSource; editing: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const toggle = () =>
    start(async () => {
      const result = await setNewsSourceActive(s.id, toInput(s, !s.active));
      setError(result.error);
      if (!result.error) toast(s.active ? "News site paused" : "News site in use again");
    });
  if (editing) return <span className="text-[13px] text-muted">Editing</span>;
  return (
    <div className="flex flex-col items-end gap-1.5">
      {/* Icons only: each one's name is its tooltip and its label for screen readers */}
      <div className="flex justify-end gap-1.5">
        <IconButton label="Edit" icon={<PencilSimpleIcon size={16} aria-hidden />} onClick={onEdit} aria-describedby={`news-source-${s.id}`} />
        <IconButton
          label={s.active ? "Pause" : "Use again"}
          icon={s.active ? <PauseIcon size={16} aria-hidden /> : <PlayIcon size={16} aria-hidden />}
          onClick={toggle}
          disabled={pending}
          aria-describedby={`news-source-${s.id}`}
        />
      </div>
      {error && (
        <p role="alert" className="max-w-[240px] text-right text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Add (no `source`) or edit form. The backend reduces a pasted address to its domain and checks every field. */
export function NewsSourceForm({ source, onDone }: { source?: NewsSource; onDone: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    withToast(saveNewsSource.bind(null, source?.id ?? null), source ? "News site saved" : "News site added", onDone),
    {},
  );
  const prefix = source ? `news-source-${source.id}` : "news-source-new";

  // Submit without React's automatic form reset, so a rejected save keeps what was typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={source ? `Edit news site ${source.name}` : "Add news site"}
      className="mt-4 max-w-[760px]"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${prefix}-name`}>
          <input id={`${prefix}-name`} name="name" defaultValue={source?.name} required autoFocus className={`${inputClass} h-10`} />
        </Field>
        <Field label="Domain" hint="a pasted link works too" htmlFor={`${prefix}-domain`}>
          <input
            id={`${prefix}-domain`}
            name="domain"
            inputMode="url"
            placeholder="vnexpress.net"
            defaultValue={source?.domain}
            required
            className={`${inputClass} h-10`}
          />
        </Field>
        <label className="flex items-center gap-2.5 text-sm text-ink sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={source?.active ?? true} className="size-4 accent-brand" />
          Let the AI search this site
        </label>
      </div>
      {state.error && (
        <p role="alert" className="mt-4 flex items-start gap-1.5 text-sm text-danger">
          <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
          {state.error}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : source ? "Save changes" : "Add news site"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
