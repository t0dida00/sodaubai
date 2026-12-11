"use client";

import { PauseIcon, PencilSimpleIcon, PlayIcon, PlusIcon, ShieldCheckIcon, SignInIcon, UserGearIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { startTransition, useActionState, useState, useTransition, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { toast, withToast } from "@/components/ui/toast";
import { DataTable, type Column } from "@/components/ui/data-table";
import { State } from "@/components/ui/state";
import { formatDateTime } from "@/lib/format";
import type { BotAccount } from "@/types/admin";
import { checkBot, loginBot, saveBot, setBotStatus, type ActionState } from "../../actions";
import { Field, inputClass } from "../fields";
import { BotStatusBadge } from "../marks";
import { BotCsv } from "./bot-csv";

const needsPerson = (b: BotAccount) => b.status === "checkpoint" || b.status === "error";

/**
 * Crawler accounts. Only the bot's name, the account's name and the name of the secret on the crawler host are stored here; the login session
 * itself never passes through the admin. Editors can only activate or pause an account: when Facebook asks for a
 * verification the crawler stops that account, and a person must sort it out on the crawler host first.
 */
export function BotManager({ bots }: { bots: BotAccount[] }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <p className="text-sm text-muted">
          {bots.filter((b) => b.status === "active").length} active · {bots.length} accounts
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <BotCsv count={bots.length} />
          {editing !== "new" && (
            <Button variant="primary" onClick={() => setEditing("new")}>
              <PlusIcon size={16} weight="bold" aria-hidden /> Add account
            </Button>
          )}
        </div>
      </div>

      {editing === "new" && (
        <div className="border-b border-line py-5">
          <h2 className="text-[17px] font-bold text-ink">Add account</h2>
          <p className="mt-1 text-[13px] text-muted">A new account starts Paused; activate it once its secret is ready.</p>
          <BotForm onDone={close} />
        </div>
      )}

      <DataTable
        label="Bot accounts"
        columns={columns(editing, setEditing)}
        rows={bots}
        rowKey={(b) => b.id}
        expanded={(b) => editing === b.id && <BotForm key={JSON.stringify(b)} bot={b} onDone={close} />}
        empty={
          editing !== "new" && (
            <State
              icon={<UserGearIcon size={28} className="text-muted" />}
              title="No accounts yet"
              text="Add a crawler account, then activate it once its secret on the crawler machine is ready."
            />
          )
        }
        minWidth={1200}
      />
    </>
  );
}

function columns(editing: number | "new" | null, setEditing: (id: number) => void): Column<BotAccount>[] {
  return [
    {
      key: "index",
      header: "#",
      className: "w-[40px] tabular-nums text-muted",
      cell: (_b, i) => i + 1,
    },
    {
      key: "account",
      header: "Account",
      className: "w-[150px]",
      cell: (b) => (b.account ? <span className="text-ink [overflow-wrap:anywhere]">{b.account}</span> : <span className="text-muted">—</span>),
    },
    {
      key: "label",
      header: "Bot name",
      // The only flexible column: keep it wide enough for the crawler's note
      className: "min-w-[200px]",
      cell: (b) => (
        <div className="max-w-[320px]">
          <p id={`bot-${b.id}`} className="font-semibold text-ink">
            {b.label}
          </p>
          {b.statusMessage && (
            <p className={`mt-0.5 text-[13px] ${needsPerson(b) ? "text-danger" : "text-muted"}`}>{b.statusMessage}</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      className: "w-[120px] whitespace-nowrap",
      cell: (b) => <BotStatusBadge status={b.status} />,
    },
    {
      key: "secret",
      header: "Secret",
      className: "w-[165px]",
      cell: (b) => <code className="rounded [overflow-wrap:anywhere] bg-surface px-1 py-px font-mono text-[12px] text-ink">{b.secretRef}</code>,
    },
    {
      key: "lastUsedAt",
      header: "Last used",
      className: "w-[150px] whitespace-nowrap",
      cell: (b) =>
        b.lastUsedAt ? (
          <time dateTime={b.lastUsedAt} className="tabular-nums text-muted">
            {formatDateTime(b.lastUsedAt)}
          </time>
        ) : (
          <span className="text-muted">Never</span>
        ),
    },
    {
      key: "updatedAt",
      header: "Last updated",
      className: "w-[150px] whitespace-nowrap",
      cell: (b) => (
        <time dateTime={b.updatedAt} className="tabular-nums text-muted">
          {formatDateTime(b.updatedAt)}
        </time>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-[290px] text-right",
      cell: (b) => <BotActions bot={b} editing={editing === b.id} onEdit={() => setEditing(b.id)} />,
    },
  ];
}

function BotActions({ bot: b, editing, onEdit }: { bot: BotAccount; editing: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  // Re-activating an account the crawler stopped needs a confirmation: someone must have fixed it first
  const [confirming, setConfirming] = useState(false);
  const next = b.status === "active" ? "paused" : "active";
  const run = () =>
    start(async () => {
      const result = await setBotStatus(b.id, { label: b.label, account: b.account, secretRef: b.secretRef, status: next });
      setError(result.error);
      setConfirming(false);
      if (!result.error) toast(next === "active" ? "Account activated" : "Account paused");
    });

  // "Log in": the backend opens a browser window on the crawler's machine and waits for a person to log in there
  const [loggingIn, startLogin] = useTransition();
  const login = () =>
    startLogin(async () => {
      const result = await loginBot(b.id);
      setError(result.error);
      if (!result.error) toast("Account logged in");
    });

  // "Check login": opens the platform with the account's stored session and says whether it still works. An
  // expired session or a checkpoint otherwise only shows up when the next crawl fails.
  const [checking, startCheck] = useTransition();
  const check = () =>
    startCheck(async () => {
      const result = await checkBot(b.id);
      setError(result.error);
      if (result.error || !result.check) return;
      // A refused account has just been stopped by the backend: its row says so, the toast says why.
      toast(result.check.message);
    });

  if (editing) return <span className="text-[13px] text-muted">Editing</span>;
  if (checking) {
    return (
      <p role="status" className="ml-auto text-right text-[13px] text-ink">
        Checking the login…
      </p>
    );
  }
  if (loggingIn) {
    return (
      <p role="status" className="ml-auto max-w-[260px] text-right text-[13px] text-ink">
        Waiting for the login… Log in in the Chrome window that just opened on the crawler machine.
      </p>
    );
  }
  return (
    <div className="flex flex-col items-end gap-1.5">
      {confirming ? (
        <div role="group" aria-label="Confirm reactivation" className="flex flex-col items-end gap-1.5">
          <span className="text-right text-[13px] text-ink">Verified the account again on the crawler machine?</span>
          <div className="flex gap-1.5">
            <Button size="sm" variant="primary" onClick={run} disabled={pending} aria-describedby={`bot-${b.id}`}>
              Reactivate
            </Button>
            <Button size="sm" onClick={() => setConfirming(false)} disabled={pending}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        /* Icons only: each one's name is its tooltip and its label for screen readers */
        <div className="flex justify-end gap-1.5">
          <IconButton
            label="Check login"
            icon={<ShieldCheckIcon size={16} aria-hidden />}
            onClick={check}
            disabled={pending}
            aria-describedby={`bot-${b.id}`}
          />
          <IconButton
            label="Log in"
            icon={<SignInIcon size={16} aria-hidden />}
            onClick={login}
            disabled={pending}
            aria-describedby={`bot-${b.id}`}
          />
          <IconButton label="Edit" icon={<PencilSimpleIcon size={16} aria-hidden />} onClick={onEdit} aria-describedby={`bot-${b.id}`} />
          <IconButton
            label={next === "active" ? "Activate" : "Pause"}
            icon={next === "active" ? <PlayIcon size={16} aria-hidden /> : <PauseIcon size={16} aria-hidden />}
            onClick={needsPerson(b) ? () => setConfirming(true) : run}
            disabled={pending}
            aria-describedby={`bot-${b.id}`}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="max-w-[240px] text-right text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Add (no `bot`) or edit form: bot name, account name (optional) and secret name. No credentials. */
export function BotForm({ bot, onDone }: { bot?: BotAccount; onDone: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    withToast(saveBot.bind(null, bot?.id ?? null), bot ? "Account saved" : "Account added", onDone),
    {},
  );
  const prefix = bot ? `bot-${bot.id}` : "bot-new";

  // Submit without React's automatic form reset, so a rejected save keeps what was typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={submit} noValidate aria-label={bot ? `Edit account ${bot.label}` : "Add account"} className="mt-4 max-w-[760px]">
      {/* Editing keeps an active account active; any other status is saved as paused */}
      <input type="hidden" name="status" value={bot?.status === "active" ? "active" : "paused"} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Bot name" htmlFor={`${prefix}-label`}>
          <input id={`${prefix}-label`} name="label" defaultValue={bot?.label} required autoFocus className={`${inputClass} h-10`} />
        </Field>
        <Field label="Account" hint="optional" htmlFor={`${prefix}-account`}>
          <input
            id={`${prefix}-account`}
            name="account"
            defaultValue={bot?.account}
            placeholder="name or profile link"
            autoComplete="off"
            spellCheck={false}
            className={`${inputClass} h-10`}
          />
        </Field>
        <Field label="Secret name" htmlFor={`${prefix}-secret`}>
          <input
            id={`${prefix}-secret`}
            name="secretRef"
            defaultValue={bot?.secretRef}
            placeholder="crawler/fb-saigon-1"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${prefix}-secret-hint`}
            required
            className={`${inputClass} h-10 font-mono`}
          />
        </Field>
      </div>
      <p id={`${prefix}-secret-hint`} className="mt-2 text-[13px] text-muted">
        Enter only the name of the secret holding the login session on the crawler machine. Never paste a cookie or a password here.
      </p>
      {bot && needsPerson(bot) && (
        <p className="mt-2 text-[13px] text-warn">Saving moves the account to Paused.</p>
      )}
      {state.error && (
        <p role="alert" className="mt-4 flex items-start gap-1.5 text-sm text-danger">
          <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
          {state.error}
        </p>
      )}
      <div className="mt-5 flex gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : bot ? "Save changes" : "Add account"}
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
