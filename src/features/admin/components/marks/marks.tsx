import { ADMIN_STATE_LABEL, BOT_STATUS_LABEL, RUN_STATUS_LABEL } from "@/lib/constants";
import type { AdminState, BotStatus, RunStatus } from "@/types/admin";
import type { ReactNode } from "react";

const STATE_STYLE: Record<AdminState, string> = {
  draft: "bg-warn-soft text-warn",
  published: "bg-blip text-brand-dark",
  rejected: "bg-surface text-muted",
  removed: "bg-danger-soft text-danger",
};

/** Review state as a small pill. */
export function StateBadge({ state }: { state: AdminState }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATE_STYLE[state]}`}>
      {ADMIN_STATE_LABEL[state]}
    </span>
  );
}

export type Tone = "ok" | "neutral" | "warn" | "danger";

const TONE_STYLE: Record<Tone, string> = {
  ok: "bg-blip text-brand-dark",
  neutral: "bg-surface text-muted",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

/** A small status pill. */
export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${TONE_STYLE[tone]}`}>
      {children}
    </span>
  );
}

const BOT_TONE: Record<BotStatus, Tone> = { active: "ok", paused: "neutral", checkpoint: "danger", error: "danger" };

export function BotStatusBadge({ status }: { status: BotStatus }) {
  return <Pill tone={BOT_TONE[status]}>{BOT_STATUS_LABEL[status]}</Pill>;
}

const RUN_TONE: Record<RunStatus, Tone> = { succeeded: "ok", running: "warn", failed: "danger", skipped: "neutral" };

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return <Pill tone={RUN_TONE[status]}>{RUN_STATUS_LABEL[status]}</Pill>;
}

/** Online/offline (or on/off) as a dot and a label. */
export function OnlineMark({ online, on = "Online", off = "Offline" }: { online: boolean; on?: string; off?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]">
      <span aria-hidden className={`size-2 rounded-full ${online ? "bg-brand" : "bg-line-strong"}`} />
      <span className={online ? "text-ink" : "text-muted"}>{online ? on : off}</span>
    </span>
  );
}
