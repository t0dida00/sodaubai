"use client";

import { useState, useTransition } from "react";
import { Button, type ButtonVariant } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
  STATE_ACTION_LABEL,
  STATE_DONE_LABEL,
  STATE_TRANSITIONS,
} from "@/lib/constants";
import type { AdminState, Removal } from "@/types/admin";
import { changeState } from "../../actions";
import {
  NO_REMOVAL,
  RemovalReasonFields,
  removalReady,
} from "./removal-reason";

export const STATE_BUTTON_VARIANT: Record<AdminState, ButtonVariant> = {
  published: "primary",
  draft: "secondary",
  rejected: "danger",
  removed: "danger",
};

/** Changes that touch the public site ask for a second click. */
export const NEEDS_CONFIRM: AdminState[] = ["published", "removed"];

/** Button label for moving a post from one state to another. */
export const stateActionLabel = (from: AdminState, to: AdminState) =>
  to === "published" && from === "removed"
    ? "Republish"
    : STATE_ACTION_LABEL[to];

/**
 * Quick state change from a list row (posts table, dashboard queue). Same rules as the review screen: publishing and
 * taking down need an inline confirmation (taking down also a reason, RemovalReasonFields); the backend checks the transition again and its message is shown here.
 * `describedBy` points at the row's title, so screen readers hear which post a button acts on.
 */
export function PostStateActions({
  id,
  state,
  describedBy,
}: {
  id: string;
  state: AdminState;
  describedBy?: string;
}) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState<AdminState | null>(null);
  const [error, setError] = useState<string>();
  const [removal, setRemoval] = useState<Removal>(NO_REMOVAL);

  const move = (to: AdminState) =>
    start(async () => {
      setError(undefined);
      const result = await (to === "removed" ? changeState(id, state, to, removal) : changeState(id, state, to));
      setConfirming(null);
      setError(result.error);
      if (!result.error) toast(STATE_DONE_LABEL[to]);
    });

  return (
    <div className="flex flex-col items-end gap-1.5">
      {confirming === "removed" && (
        <RemovalReasonFields value={removal} onChange={setRemoval} compact />
      )}
      <div className="flex flex-wrap justify-end gap-1.5">
        {confirming ? (
          <>
            <Button
              size="sm"
              variant={STATE_BUTTON_VARIANT[confirming]}
              disabled={
                pending || (confirming === "removed" && !removalReady(removal))
              }
              onClick={() => move(confirming)}
              aria-describedby={describedBy}
            >
              {pending
                ? "Working…"
                : confirming === "published"
                  ? "Confirm publish"
                  : "Confirm deny"}
            </Button>
            <Button
              size="sm"
              disabled={pending}
              onClick={() => {
                setConfirming(null);
                setRemoval(NO_REMOVAL);
              }}
            >
              Cancel
            </Button>
          </>
        ) : (
          STATE_TRANSITIONS[state].map((to) => (
            <Button
              key={to}
              size="sm"
              variant={STATE_BUTTON_VARIANT[to]}
              disabled={pending}
              aria-describedby={describedBy}
              onClick={() =>
                NEEDS_CONFIRM.includes(to) ? setConfirming(to) : move(to)
              }
            >
              {stateActionLabel(state, to)}
            </Button>
          ))
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="max-w-[260px] text-right text-[13px] text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
