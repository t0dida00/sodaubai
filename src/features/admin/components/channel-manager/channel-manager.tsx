"use client";

import {
  ArrowsClockwiseIcon,
  ArrowUpRightIcon,
  BroadcastIcon,
  CircleNotchIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  PlusIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { startTransition, useActionState, useState, useTransition, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { GroupLogo } from "@/components/ui/group-logo";
import { followCrawl } from "../../store/crawl-watch-store";
import { State } from "@/components/ui/state";
import { toast, withToast } from "@/components/ui/toast";
import { BOT_STATUS_LABEL } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { BotAccount, Channel, ChannelInput } from "@/types/admin";
import { cancelCrawls, crawlAllChannels, crawlChannel, saveChannel, setChannelActive, type ActionState } from "../../actions";
import { Field, inputClass, SelectBox } from "../fields";
import { BotStatusBadge, Pill } from "../marks";
import { ChannelCsv } from "./channel-csv";

/**
 * Source channels ("source channels", tracked groups) the crawler fetches original posts from: add one, edit one in place, pause or resume it. A paused channel is skipped by the crawler and hidden
 * from the public group list; its posts stay.
 */
export function ChannelManager({
  channels,
  bots,
  defaultInterval,
}: {
  channels: Channel[];
  /** Crawler accounts a channel can be assigned to. */
  bots: BotAccount[];
  defaultInterval: number;
}) {
  // "new", a channel id, or null: only one form is open at a time
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);

  // "Crawl all" queues every tracked channel with an active bot; the crawler then reads them one after another
  const [asking, startAsking] = useTransition();
  const [allError, setAllError] = useState<string>();
  const ready = channels.filter((c) => c.active && c.bot && !c.crawlState);
  const crawlAll = () =>
    startAsking(async () => {
      const waiting = ready.map((c) => ({ id: c.id, name: c.name, previous: c.lastCrawl?.finishedAt ?? null }));
      const result = await crawlAllChannels();
      setAllError(result.error);
      if (result.error) return;
      waiting.forEach(followCrawl);
      toast(`Crawling ${result.queued} channel${result.queued === 1 ? "" : "s"}, one after another`);
    });

  // "Cancel all" empties the queue and stops the crawls under way, so a pass stuck on one channel frees the whole
  // list within seconds instead of running each channel to the backend's five-minute limit.
  const crawling = channels.filter((c) => c.crawlState);
  const cancelAll = () =>
    startAsking(async () => {
      const result = await cancelCrawls();
      setAllError(result.error);
      if (result.error) return;
      toast(`Stopped ${result.cancelled} crawl${result.cancelled === 1 ? "" : "s"}`);
    });

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-sm text-muted">
          {channels.filter((c) => c.active).length} tracked · {channels.length} channels
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {ready.length > 0 && (
            <Button onClick={crawlAll} disabled={asking}>
              <ArrowsClockwiseIcon size={16} aria-hidden /> {asking ? "Queueing…" : `Crawl all (${ready.length})`}
            </Button>
          )}
          {crawling.length > 0 && (
            <Button variant="danger" onClick={cancelAll} disabled={asking}>
              <XIcon size={16} aria-hidden /> {asking ? "Stopping…" : `Cancel all (${crawling.length})`}
            </Button>
          )}
          <ChannelCsv count={channels.length} bots={bots.map((b) => b.label)} />
          {editing !== "new" && (
            <Button variant="primary" onClick={() => setEditing("new")}>
              <PlusIcon size={16} weight="bold" aria-hidden /> Add source channel
            </Button>
          )}
        </div>
      </div>

      {allError && (
        <p role="alert" className="mt-2 text-[13px] text-danger">
          {allError}
        </p>
      )}

      {editing === "new" && (
        <div className="border-b border-line py-5">
          <h3 className="text-[17px] font-bold text-ink">Add source channel</h3>
          <ChannelForm bots={bots} defaultInterval={defaultInterval} onDone={close} />
        </div>
      )}

      <DataTable
        label="Source channels"
        columns={columns(editing, setEditing)}
        rows={channels}
        rowKey={(c) => c.id}
        expanded={(c) =>
          editing === c.id && (
            <ChannelForm key={JSON.stringify(c)} channel={c} bots={bots} defaultInterval={defaultInterval} onDone={close} />
          )
        }
        empty={
          editing !== "new" && (
            <State
              icon={<BroadcastIcon size={28} className="text-muted" />}
              title="No source channels yet"
              text="Add a first Facebook group, page or profile so the crawler starts collecting posts."
            />
          )
        }
        minWidth={1020}
      />
    </>
  );
}

const toInput = (c: Channel, active = c.active): ChannelInput => ({
  name: c.name,
  url: c.url,
  externalId: c.externalId ?? "",
  members: c.members,
  crawlIntervalMinutes: c.crawlIntervalMinutes,
  active,
  botId: c.bot?.id ?? null,
});

function columns(editing: string | null, setEditing: (id: string) => void): Column<Channel>[] {
  return [
    {
      key: "index",
      header: "#",
      className: "w-[40px] tabular-nums text-muted",
      cell: (_c, i) => i + 1,
    },
    {
      key: "name",
      header: "Channel",
      // The avatar of the group, page or profile (its initials while the crawler has none); a channel without a link shows its name as plain text
      cell: (c) => (
        <span className="flex min-w-0 items-center gap-2">
          <GroupLogo group={c} size={28} />
          {c.url ? (
            <a
              id={`channel-${c.id}`}
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1 rounded font-semibold text-ink underline-offset-[3px] hover:text-brand-dark hover:underline focus-visible:outline-2 focus-visible:outline-brand"
            >
              {c.name}
              <ArrowUpRightIcon size={12} weight="bold" aria-hidden className="shrink-0 text-faint" />
            </a>
          ) : (
            <span id={`channel-${c.id}`} className="min-w-0 font-semibold text-ink">
              {c.name}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "bot",
      header: "Bot",
      className: "w-[190px]",
      // The crawler account reading the channel; its status only when it is not running
      cell: (c) =>
        c.bot ? (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-ink">{c.bot.label}</span>
            {c.bot.status !== "active" && <BotStatusBadge status={c.bot.status} />}
          </span>
        ) : (
          <span className="text-muted">Not assigned</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      className: "w-[130px] whitespace-nowrap",
      cell: (c) => (c.active ? <Pill tone="ok">Tracked</Pill> : <Pill tone="neutral">Paused</Pill>),
    },
    {
      key: "lastCrawledAt",
      header: "Last crawled",
      className: "w-[150px] whitespace-nowrap",
      cell: (c) =>
        c.lastCrawledAt ? (
          <time dateTime={c.lastCrawledAt} className="tabular-nums text-muted">
            {formatDateTime(c.lastCrawledAt)}
          </time>
        ) : (
          <span className="text-muted">Never</span>
        ),
    },
    {
      key: "posts",
      header: "Posts",
      className: "w-[130px] whitespace-nowrap",
      cell: (c) => (
        <>
          <span className="tabular-nums">{c.posts.total}</span>
          {c.posts.draft > 0 && <span className="text-warn"> ({c.posts.draft} to review)</span>}
        </>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-[290px] text-right",
      cell: (c) => <ChannelActions channel={c} editing={editing === c.id} onEdit={() => setEditing(c.id)} />,
    },
  ];
}

function ChannelActions({
  channel: c,
  editing,
  onEdit,
}: {
  channel: Channel;
  editing: boolean;
  onEdit: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const toggle = () =>
    start(async () => {
      const result = await setChannelActive(c.id, toInput(c, !c.active));
      setError(result.error);
      if (!result.error) toast(c.active ? "Channel paused" : "Channel tracked again");
    });
  // "Crawl now" only queues the crawl: the backend answers at once. The shell's CrawlWatcher then keeps its progress
  // toast on screen (on every page) and reloads this list as the crawl moves on, which is what the row shows.
  const [asking, startAsking] = useTransition();
  const crawl = () =>
    startAsking(async () => {
      const previous = c.lastCrawl?.finishedAt ?? null;
      const result = await crawlChannel(c.id);
      setError(result.error);
      if (!result.error) followCrawl({ id: c.id, name: c.name, previous });
    });
  if (editing) return <span className="text-[13px] text-muted">Editing</span>;
  // While the channel is being crawled the progress takes the place of all its actions
  if (c.crawlState) {
    return (
      <span role="status" className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-ink">
        <CircleNotchIcon size={15} weight="bold" aria-hidden className="animate-spin text-brand motion-reduce:animate-none" />
        {c.crawlState === "running" ? "Crawling…" : "Waiting to crawl…"}
      </span>
    );
  }
  // The last crawl failed: say why until a later crawl goes through
  const crawlFailure = c.lastCrawl?.status === "failed" ? c.lastCrawl.message : null;
  return (
    <div className="flex flex-col items-end gap-1.5">
      {/* Icons only: each one's name is its tooltip and its label for screen readers */}
      <div className="flex items-center justify-end gap-1.5">
        {c.active && c.bot && (
          <IconButton
            label="Crawl now"
            icon={<ArrowsClockwiseIcon size={16} aria-hidden />}
            onClick={crawl}
            disabled={asking}
            aria-describedby={`channel-${c.id}`}
          />
        )}
        <IconButton label="Edit" icon={<PencilSimpleIcon size={16} aria-hidden />} onClick={onEdit} aria-describedby={`channel-${c.id}`} />
        <IconButton
          label={c.active ? "Pause" : "Track again"}
          icon={c.active ? <PauseIcon size={16} aria-hidden /> : <PlayIcon size={16} aria-hidden />}
          onClick={toggle}
          disabled={pending}
          aria-describedby={`channel-${c.id}`}
        />
      </div>
      {(error ?? crawlFailure) && (
        <p role="alert" className="max-w-[260px] text-right text-[13px] text-danger">
          {error ?? `Last crawl failed: ${crawlFailure}`}
        </p>
      )}
    </div>
  );
}

/** Add (no `channel`) or edit form. The backend checks every field and answers with the message shown here. */
export function ChannelForm({
  channel,
  bots,
  defaultInterval,
  onDone,
}: {
  channel?: Channel;
  bots: BotAccount[];
  defaultInterval: number;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    withToast(saveChannel.bind(null, channel?.id ?? null), channel ? "Channel saved" : "Channel added", onDone),
    {});
  const prefix = channel ? `channel-${channel.id}` : "channel-new";

  // Submit without React's automatic form reset, so a rejected save keeps what was typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={submit} noValidate aria-label={channel ? `Edit channel ${channel.name}` : "Add source channel"} className="mt-4 max-w-[760px]">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Channel name" htmlFor={`${prefix}-name`}>
          <input id={`${prefix}-name`} name="name" defaultValue={channel?.name} required autoFocus className={`${inputClass} h-10`} />
        </Field>
        <Field label="Group, page or profile link" hint="optional" htmlFor={`${prefix}-url`}>
          <input
            id={`${prefix}-url`}
            name="url"
            type="url"
            inputMode="url"
            placeholder="https://facebook.com/groups/… or https://facebook.com/…"
            defaultValue={channel?.url}
            className={`${inputClass} h-10`}
          />
        </Field>
        <Field label="Members" htmlFor={`${prefix}-members`}>
          <input
            id={`${prefix}-members`}
            name="members"
            inputMode="numeric"
            defaultValue={channel?.members ?? ""}
            className={`${inputClass} h-10`}
          />
        </Field>
        <Field label="Crawl interval" hint="minutes, 15–1440" htmlFor={`${prefix}-interval`}>
          <input
            id={`${prefix}-interval`}
            name="crawlIntervalMinutes"
            type="number"
            min={15}
            max={1440}
            step={5}
            defaultValue={channel?.crawlIntervalMinutes ?? defaultInterval}
            className={`${inputClass} h-10`}
          />
        </Field>
        <Field label="Bot" hint="the account that crawls this channel" htmlFor={`${prefix}-bot`}>
          <SelectBox id={`${prefix}-bot`} name="botId" defaultValue={channel?.bot?.id ?? ""} className="h-10">
              <option value="">Not assigned</option>
              {bots.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.status === "active" ? b.label : `${b.label} (${BOT_STATUS_LABEL[b.status]})`}
                </option>
              ))}
          </SelectBox>
        </Field>
        <Field label="Group ID" hint="optional" htmlFor={`${prefix}-external`}>
          <input
            id={`${prefix}-external`}
            name="externalId"
            defaultValue={channel?.externalId ?? ""}
            className={`${inputClass} h-10`}
          />
        </Field>
        <label className="flex items-center gap-2.5 self-end pb-2.5 text-sm text-ink">
          <input
            type="checkbox"
            name="active"
            defaultChecked={channel?.active ?? true}
            className="size-4 accent-brand"
          />
          Track this channel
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
          {pending ? "Saving…" : channel ? "Save changes" : "Add source channel"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
