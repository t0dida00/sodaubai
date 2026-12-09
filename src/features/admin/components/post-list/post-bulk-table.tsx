"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { toast } from "@/components/ui/toast";
import { STATE_DONE_LABEL, STATE_TRANSITIONS } from "@/lib/constants";
import type { AdminPostSummary, AdminState, Removal } from "@/types/admin";
import { changeStates } from "../../actions";
import {
  NEEDS_CONFIRM,
  NO_REMOVAL,
  RemovalReasonFields,
  removalReady,
  STATE_BUTTON_VARIANT,
  stateActionLabel,
} from "../post-state-actions";
import { columnsFor, PostTable, titleId } from "./post-table";

const CHECKBOX =
  "size-4 cursor-pointer accent-brand align-middle focus-visible:outline-2 focus-visible:outline-brand";

/** Header checkbox: ticks or clears every post on the page; half-ticked when only some are chosen. */
function SelectAll({
  checked,
  some,
  onChange,
}: {
  checked: boolean;
  some: boolean;
  onChange: (on: boolean) => void;
}) {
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
      aria-label="Select every post on this page"
      className={CHECKBOX}
    />
  );
}

/**
 * The posts table of a tab with a checkbox per row and, above it, the actions for the chosen posts: the same state
 * changes a single row offers (publishing and taking down ask for a second click). The posts are changed one by one
 * by the backend; a toast says how many went through and the reason for the ones that did not shows in the bar.
 */
export function BulkPostTable({
  posts,
  state,
  offset,
  empty,
}: {
  posts: AdminPostSummary[];
  state: AdminState;
  offset: number;
  empty?: ReactNode;
}) {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState<AdminState | null>(null);
  const [removal, setRemoval] = useState<Removal>(NO_REMOVAL);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  // Posts that left the page (changed, or another page was opened) are no longer chosen
  const selected = posts.filter((p) => chosen.has(p.id)).map((p) => p.id);
  const count = selected.length;
  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    setChosen(next);
    setConfirming(null);
  };
  const clear = () => {
    setChosen(new Set());
    setConfirming(null);
  };

  const move = (to: AdminState) =>
    start(async () => {
      setError(undefined);
      const result = await (to === "removed" ? changeStates(selected, state, to, removal) : changeStates(selected, state, to));
      setConfirming(null);
      setRemoval(NO_REMOVAL);
      setError(result.error);
      if (result.done) toast(`${STATE_DONE_LABEL[to]}: ${result.done} post${result.done === 1 ? "" : "s"}`);
      if (!result.error) setChosen(new Set());
    });

  const select: Column<AdminPostSummary> = {
    key: "select",
    header: (
      <SelectAll
        checked={posts.length > 0 && count === posts.length}
        some={count > 0}
        onChange={(on) => {
          setChosen(new Set(on ? posts.map((p) => p.id) : []));
          setConfirming(null);
        }}
      />
    ),
    className: "w-[28px]",
    card: "lead",
    cell: (post) => (
      <input
        type="checkbox"
        checked={chosen.has(post.id)}
        onChange={(e) => toggle(post.id, e.target.checked)}
        aria-label="Select post"
        aria-describedby={titleId(post)}
        className={`mt-0.5 ${CHECKBOX}`}
      />
    ),
  };

  if (posts.length === 0 && empty !== undefined) return <>{empty}</>;
  return (
    <>
      <div
        role="group"
        aria-label="Bulk actions"
        className="flex min-h-[52px] flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2"
      >
        {count === 0 ? (
          <p className="text-sm text-muted">Select posts to act on them together</p>
        ) : (
          <>
            <p
              aria-live="polite"
              className="mr-1 text-sm font-semibold text-ink"
            >
              {count} selected
            </p>
            {confirming ? (
              <>
                {confirming === "removed" && (
                  <RemovalReasonFields
                    value={removal}
                    onChange={setRemoval}
                    compact
                  />
                )}
                <Button
                  size="sm"
                  variant={STATE_BUTTON_VARIANT[confirming]}
                  disabled={
                    pending ||
                    (confirming === "removed" && !removalReady(removal))
                  }
                  onClick={() => move(confirming)}
                >
                  {pending
                    ? "Working…"
                    : `Confirm ${confirming === "published" ? "publishing" : "denying"} ${count} post${count === 1 ? "" : "s"}`}
                </Button>
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() => setConfirming(null)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                {STATE_TRANSITIONS[state].map((to) => (
                  <Button
                    key={to}
                    size="sm"
                    variant={STATE_BUTTON_VARIANT[to]}
                    disabled={pending}
                    onClick={() =>
                      NEEDS_CONFIRM.includes(to) ? setConfirming(to) : move(to)
                    }
                  >
                    {pending
                      ? "Working…"
                      : `${stateActionLabel(state, to)} (${count})`}
                  </Button>
                ))}
                <Button size="sm" disabled={pending} onClick={clear}>
                  Clear selection
                </Button>
              </>
            )}
          </>
        )}
        {error && (
          <p
            role="alert"
            className="w-full text-[13px] text-danger sm:ml-auto sm:w-auto"
          >
            {error}
          </p>
        )}
      </div>
      <PostTable
        posts={posts}
        offset={offset}
        leading={[select]}
        columns={columnsFor(state)}
        minWidth={state === "removed" ? 1810 : 1590}
      />
    </>
  );
}
