"use client";

import { CheckCircleIcon, MegaphoneIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";

// 16px text: Safari on iPhone zooms in on a smaller field when it gets the focus
const fieldClass =
  "mt-1 w-full rounded-lg border border-line-strong bg-page px-3 text-base text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/15";

/**
 * "Đề xuất vụ việc": opens a dialog where a visitor pastes the link to a post about an incident, with an optional
 * note, name and email. Sent to /api/post-request; the editors see it under "Post requests" in the admin.
 * It is a tinted, rounded button that draws the eye, the same in the top bar and under the home page's search box.
 */
/** `className` lets a caller make it fill its line where the words would otherwise overflow a narrow screen. */
export function SuggestButton({ className = "" }: { className?: string } = {}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* On the landing pages this becomes the filled primary button: see `.landing .suggest-button` in globals.css */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`suggest-button inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-blip px-3.5 align-middle text-sm font-semibold text-brand-dark transition hover:bg-brand hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`}
      >
        <MegaphoneIcon size={16} aria-hidden /> Đề xuất vụ việc
      </button>
      {open && <SuggestDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function SuggestDialog({ onClose }: { onClose: () => void }) {
  const id = useId();
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const first = useRef<HTMLInputElement>(null);

  // Esc closes; focus starts in the link field; the page behind does not scroll
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!String(fd.get("url") ?? "").trim()) {
      setError("Vui lòng dán đường link tới bài viết");
      first.current?.focus();
      return;
    }
    start(async () => {
      setError(undefined);
      const res = await fetch("/api/post-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd)),
      }).catch(() => null);
      if (res?.status === 201) {
        setSent(true);
        return;
      }
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Chưa gửi được đề xuất, vui lòng thử lại sau");
    });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} className="max-h-full w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <h2 id={`${id}-title`} className="min-w-0 flex-1 text-[19px] font-bold text-ink">
            Đề xuất vụ việc
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="-mt-1 -mr-1 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            <XIcon size={18} />
          </button>
        </div>
        {sent ? (
          <div role="status" className="mt-4">
            <p className="flex items-center gap-2 text-[16px] font-semibold text-ink">
              <CheckCircleIcon size={22} weight="fill" aria-hidden className="text-brand" /> Đã gửi đề xuất
            </p>
            <p className="mt-2 text-[15px] text-muted">Cảm ơn bạn. Biên tập viên sẽ xem bài viết trước khi quyết định có đăng hay không.</p>
            <div className="mt-5 flex justify-end">
              <Button variant="primary" onClick={onClose}>
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-2 space-y-4">
            {/* A trap for bots: hidden from people and screen readers, so only a bot fills it, and the backend drops that form */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor={`${id}-website`}>Website</label>
              <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>
            <p className="text-[15px] text-muted">Dán link bài viết về một vụ việc bạn muốn chúng tôi xem xét.</p>
            <div>
              <label htmlFor={`${id}-url`} className="text-sm font-medium text-ink">
                Link bài viết
              </label>
              <input
                ref={first}
                id={`${id}-url`}
                name="url"
                type="url"
                inputMode="url"
                required
                maxLength={2000}
                placeholder="https://…"
                aria-invalid={error ? true : undefined}
                className={`${fieldClass} h-10`}
              />
            </div>
            <div>
              <label htmlFor={`${id}-note`} className="text-sm font-medium text-ink">
                Ghi chú <span className="font-normal text-muted">(không bắt buộc)</span>
              </label>
              <textarea
                id={`${id}-note`}
                name="note"
                rows={3}
                maxLength={2000}
                placeholder="Vụ việc là gì, xảy ra ở đâu…"
                className={`${fieldClass} py-2`}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-name`} className="text-sm font-medium text-ink">
                  Tên <span className="font-normal text-muted">(không bắt buộc)</span>
                </label>
                <input id={`${id}-name`} name="name" maxLength={120} autoComplete="name" className={`${fieldClass} h-10`} />
              </div>
              <div>
                <label htmlFor={`${id}-email`} className="text-sm font-medium text-ink">
                  Email <span className="font-normal text-muted">(không bắt buộc)</span>
                </label>
                <input id={`${id}-email`} name="email" type="email" maxLength={200} autoComplete="email" className={`${fieldClass} h-10`} />
              </div>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <p className="text-[13px] text-muted">
              Tên và email chỉ dùng để liên hệ lại với bạn khi cần, và được xoá 90 ngày sau khi đề xuất được xử lý.
            </p>
            <div className="flex justify-end gap-2">
              <Button onClick={onClose}>Hủy</Button>
              <Button type="submit" variant="primary" disabled={pending}>
                {pending ? "Đang gửi…" : "Gửi"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
