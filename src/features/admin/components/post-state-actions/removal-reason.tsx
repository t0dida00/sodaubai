"use client";

import { useId } from "react";
import { REMOVAL_REASON_LABEL } from "@/lib/constants";
import type { Removal, RemovalReason } from "@/types/admin";
import { SelectCaret } from "../fields";

/** No reason chosen yet: taking a post down waits until there is one. */
export const NO_REMOVAL: Removal = { reason: "", note: "" };

/** Whether a removal can be sent: a reason, and a note when the reason is "Khác" (other). */
export const removalReady = (r: Removal) =>
  r.reason !== "" && (r.reason !== "other" || r.note.trim() !== "");

/**
 * Why a post is taken down: one reason from REMOVAL_REASON_LABEL and an optional note (required for "Khác"). Shown
 * in every take-down confirmation (table row, bulk bar, review screen); stored with the post and shown as its "Reason".
 */
export function RemovalReasonFields({
  value,
  onChange,
  compact = false,
}: {
  value: Removal;
  onChange: (next: Removal) => void;
  /** Smaller controls for table rows. */
  compact?: boolean;
}) {
  const id = useId();
  const control = `rounded-lg border border-line-strong bg-white px-3 text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 ${
    compact ? "h-8 text-base" : "h-9 text-base" // 16px: Safari on iPhone zooms in on a smaller field
  }`;
  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${compact ? "justify-end" : ""}`}
    >
      <label htmlFor={`${id}-reason`} className="sr-only">
        Reason for denying
      </label>
      {/* The shared dropdown look: own caret 12px from the edge, text clear of it */}
      <span className="relative block">
        <select
          id={`${id}-reason`}
          value={value.reason}
          onChange={(e) => onChange({ ...value, reason: e.target.value as RemovalReason | "" })}
          className={`${control} cursor-pointer appearance-none pr-9`}
        >
          <option value="" disabled>
            Choose a reason…
          </option>
          {(Object.entries(REMOVAL_REASON_LABEL) as [RemovalReason, string][]).map(([reason, label]) => (
            <option key={reason} value={reason}>
              {label}
            </option>
          ))}
        </select>
        <SelectCaret />
      </span>
      <label htmlFor={`${id}-note`} className="sr-only">
        Reason note
      </label>
      <input
        id={`${id}-note`}
        value={value.note}
        maxLength={500}
        onChange={(e) => onChange({ ...value, note: e.target.value })}
        placeholder={
          value.reason === "other"
            ? "Explain the reason (required)"
            : "Note (optional)"
        }
        className={`${control} ${compact ? "w-44" : "w-64"}`}
      />
    </div>
  );
}
