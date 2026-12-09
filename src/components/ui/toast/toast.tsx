"use client";

import { CheckCircleIcon, CircleNotchIcon, XIcon } from "@phosphor-icons/react";
import { useEffect } from "react";
import { create } from "zustand";

/** How long a toast stays before it leaves by itself. */
export const TOAST_MS = 4000;
/** Older toasts make room when more than this many are on screen. */
const MAX_TOASTS = 3;

interface ToastItem {
  id: number;
  message: string;
  /** Work still going on: the toast shows a spinner and stays until it is finished or closed. */
  pending?: boolean;
}

interface ToastState {
  toasts: ToastItem[];
  nextId: number;
  show: (message: string, pending?: boolean) => number;
  update: (id: number, message: string) => void;
  finish: (id: number, message: string) => void;
  dismiss: (id: number) => void;
}

/** Makes room for a new toast: confirmations leave before toasts of work still going on. */
function trim(toasts: ToastItem[]): ToastItem[] {
  const kept = [...toasts];
  while (kept.length > MAX_TOASTS) {
    const done = kept.findIndex((t) => !t.pending);
    kept.splice(done === -1 ? 0 : done, 1);
  }
  return kept;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  nextId: 1,
  show: (message, pending = false) => {
    const id = get().nextId;
    set((s) => ({ toasts: trim([...s.toasts, { id, message, pending }]), nextId: id + 1 }));
    return id;
  },
  update: (id, message) => set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, message } : t)) })),
  finish: (id, message) => {
    // Closed by the person meanwhile: the outcome is still worth a toast
    if (!get().toasts.some((t) => t.id === id)) get().show(message);
    else set((s) => ({ toasts: s.toasts.map((t) => (t.id === id ? { ...t, message, pending: false } : t)) }));
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Shows a short confirmation that an action went through. Callable from anywhere on the client. */
export const toast = (message: string) => {
  useToastStore.getState().show(message);
};

/**
 * A toast for work that goes on in the background: it shows a spinner and stays on screen. Change its text with
 * `update`, turn it into the usual confirmation (which then leaves by itself) with `done`, or take it away with
 * `dismiss` when the work failed (errors are shown next to their control, never in a toast).
 */
export function toastProgress(message: string) {
  const store = useToastStore.getState();
  const id = store.show(message, true);
  return {
    update: (text: string) => useToastStore.getState().update(id, text),
    done: (text: string) => useToastStore.getState().finish(id, text),
    dismiss: () => useToastStore.getState().dismiss(id),
  };
}

/**
 * Wraps a form action (as given to useActionState) so a successful result also shows a toast. The toast is raised
 * here, not in an effect on the returned state: a form that is remounted or closed by its own success would never
 * run that effect. For the same reason `onSuccess` (e.g. closing the form) is called here.
 */
export function withToast<S extends { error?: string }, P>(
  action: (prev: S, payload: P) => Promise<S>,
  message: string,
  onSuccess?: () => void,
): (prev: S, payload: P) => Promise<S> {
  return async (prev, payload) => {
    const result = await action(prev, payload);
    if (!result.error) {
      toast(message);
      onSuccess?.();
    }
    return result;
  };
}

/**
 * The stack of toasts, fixed to the bottom-right corner (full width with margins on phones). Render it once per area
 * that uses `toast()`. The list is a polite live region, so screen readers announce each message.
 */
export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6"
    >
      {toasts.map((t) => (
        <Toast key={t.id} {...t} />
      ))}
    </div>
  );
}

function Toast({ id, message, pending }: ToastItem) {
  const dismiss = useToastStore((s) => s.dismiss);
  // A toast of work still going on stays; the countdown starts once it is finished
  useEffect(() => {
    if (pending) return;
    const timer = setTimeout(() => dismiss(id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [id, pending, dismiss]);

  return (
    <div className="toast-in pointer-events-auto flex w-full max-w-[360px] items-start gap-2.5 rounded-lg bg-ink py-2.5 pl-3 pr-2 text-sm text-white shadow-lg sm:w-auto sm:min-w-[260px]">
      {pending ? (
        <CircleNotchIcon
          size={18}
          weight="bold"
          aria-hidden
          data-pending
          className="mt-px shrink-0 animate-spin text-white/80 motion-reduce:animate-none"
        />
      ) : (
        <CheckCircleIcon size={18} weight="fill" aria-hidden className="mt-px shrink-0 text-blip" />
      )}
      <p className="min-w-0 flex-1 leading-snug">{message}</p>
      <button
        type="button"
        onClick={() => dismiss(id)}
        aria-label="Dismiss notification"
        className="-my-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        <XIcon size={14} weight="bold" aria-hidden />
      </button>
    </div>
  );
}
