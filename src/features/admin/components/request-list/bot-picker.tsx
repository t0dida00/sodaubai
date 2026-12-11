"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { BotAccount } from "@/types/admin";
import { SelectCaret, selectClass } from "../fields";

/**
 * Asks which crawler account should read a Facebook post. A post is visible to some accounts and not others
 * (a closed group, a blocked profile), so the choice is the editor's rather than the code's. The first active
 * account is chosen when it opens, so pressing Enter reads straight away.
 */
export function BotPicker({
  bots,
  title,
  description,
  onPick,
  onClose,
}: {
  bots: BotAccount[];
  title: string;
  description: string;
  onPick: (botId: number) => void;
  onClose: () => void;
}) {
  const id = useId();
  const active = bots.filter((b) => b.status === "active");
  const [chosen, setChosen] = useState(() => active[0]?.id ?? 0);
  const select = useRef<HTMLSelectElement>(null);

  // Esc closes; the choice takes the focus; the page behind does not scroll
  useEffect(() => {
    select.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-labelledby={id} className="w-full max-w-md rounded-xl bg-page p-5 shadow-xl">
        <h2 id={id} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{description}</p>

        {active.length === 0 ? (
          <p className="mt-4 text-sm text-danger">
            No active bot account. Add or activate one under Bot accounts first.
          </p>
        ) : (
          <div className="mt-4">
            <label htmlFor={`${id}-bot`} className="text-sm font-medium text-ink">
              Bot account
            </label>
            <div className="relative mt-1">
              <select
                id={`${id}-bot`}
                ref={select}
                value={chosen}
                onChange={(e) => setChosen(Number(e.target.value))}
                className={selectClass}
              >
                {active.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                    {b.account ? ` · ${b.account}` : ""}
                  </option>
                ))}
              </select>
              <SelectCaret />
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={!chosen} onClick={() => onPick(chosen)}>
            Read the post
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
