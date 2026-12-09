"use client";

import { CheckCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { TAKEDOWN_RELATION_LABEL } from "@/lib/constants";

// 16px text: Safari on iPhone zooms in on a smaller field when it gets the focus
const fieldClass =
  "mt-1 w-full rounded-lg border border-line-strong bg-white px-3 text-base text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-2 focus:ring-brand/15";

/**
 * Request to take a post down, for someone the post names (or their representative). Sent to /api/takedown; the
 * editors are told and answer through the contact given. Keeps what was typed when the request is refused.
 */
export function TakedownForm({ postId, postTitle }: { postId: string; postTitle: string }) {
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      setError(undefined);
      const res = await fetch("/api/takedown", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ postId, ...Object.fromEntries(fd) }),
      }).catch(() => null);
      if (res?.status === 201) {
        setSent(true);
        return;
      }
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Chưa gửi được yêu cầu, vui lòng thử lại sau");
    });
  };

  if (sent) {
    return (
      <div role="status" className="mt-6 border-t border-line pt-5">
        <p className="flex items-center gap-2 text-[17px] font-semibold text-ink">
          <CheckCircleIcon size={22} weight="fill" aria-hidden className="text-brand" /> Đã gửi yêu cầu
        </p>
        <p className="mt-2 text-[15px] text-muted">
          Chúng tôi sẽ xem xét và liên hệ lại với bạn qua thông tin bạn để lại.
        </p>
        <Link href={`/posts/${postId}`} className="mt-4 inline-block text-[15px] font-semibold text-brand-dark hover:underline">
          Quay lại bài viết
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 max-w-[640px] space-y-5 border-t border-line pt-5">
      <p className="text-[15px] text-muted">
        Bài viết: <span className="font-semibold text-ink">{postTitle}</span>
      </p>
      <div>
        <label htmlFor="takedown-name" className="text-sm font-medium text-ink">
          Họ tên
        </label>
        <input id="takedown-name" name="name" required maxLength={120} autoComplete="name" className={`${fieldClass} h-10`} />
      </div>
      <div>
        <label htmlFor="takedown-contact" className="text-sm font-medium text-ink">
          Email hoặc số điện thoại
        </label>
        <input id="takedown-contact" name="contact" required maxLength={200} autoComplete="email" className={`${fieldClass} h-10`} />
      </div>
      <fieldset>
        <legend className="text-sm font-medium text-ink">Bạn là</legend>
        <div className="mt-1 space-y-1.5">
          {(Object.entries(TAKEDOWN_RELATION_LABEL) as [string, string][]).map(([value, label], i) => (
            <label key={value} className="flex items-center gap-2 text-[15px] text-ink">
              <input type="radio" name="relation" value={value} defaultChecked={i === 0} className="size-4 shrink-0 accent-brand" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="takedown-reason" className="text-sm font-medium text-ink">
          Lý do
        </label>
        <textarea
          id="takedown-reason"
          name="reason"
          required
          rows={5}
          maxLength={2000}
          placeholder="Cho biết vì sao bài viết cần được gỡ, ví dụ thông tin sai, ảnh hưởng tới bạn…"
          className={`${fieldClass} py-2`}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <p className="text-[13px] text-muted">
        Chúng tôi chỉ dùng thông tin này để xem xét yêu cầu và liên hệ lại với bạn, và xoá nó 90 ngày sau khi xử lý xong.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 items-center rounded-lg bg-brand px-5 text-[15px] font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "Đang gửi…" : "Gửi yêu cầu"}
      </button>
    </form>
  );
}
