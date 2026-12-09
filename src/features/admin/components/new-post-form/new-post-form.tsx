"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { toast } from "@/components/ui/toast";
import { CATEGORY_LIST } from "@/lib/categories";
import type { Channel } from "@/types/admin";
import { createPost, type ActionState } from "../../actions";
import { Field, inputClass, SelectBox } from "../fields";

/**
 * Manual post: the editor pastes a post they found. It becomes a draft and opens in the normal review screen; it is
 * published as pasted, like a crawled post.
 */
export function NewPostForm({ channels, defaultUrl }: { channels: Channel[]; defaultUrl?: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    async (prev, fd) => {
      // A success ends in a redirect to the new draft, which never returns here: announce it from the result
      const result = await createPost(prev, fd);
      if (result.href) {
        toast("Draft created");
        router.push(result.href);
      }
      return result;
    },
    {},
  );

  // Submit without React's automatic form reset, so a rejected post keeps what was typed
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={submit} noValidate aria-label="New manual post" className="max-w-[760px]">
      <Section title="Original post" className="mt-6">
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Channel" htmlFor="groupId">
            <SelectBox id="groupId" name="groupId" defaultValue="" required className="h-10">
              <option value="" disabled>
                Choose a channel
              </option>
              {channels.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectBox>
          </Field>
          <Field label="Posted at" htmlFor="postedAt">
            <input id="postedAt" name="postedAt" type="datetime-local" required className={`${inputClass} h-10`} />
          </Field>
          <Field label="Original post link" htmlFor="url" className="sm:col-span-2">
            <input
              id="url"
              name="url"
              type="url"
              inputMode="url"
              placeholder="https://facebook.com/groups/…/posts/…"
              defaultValue={defaultUrl}
              required
              className={`${inputClass} h-10`}
            />
          </Field>
          <Field label="Original post text" htmlFor="content" className="sm:col-span-2">
            <textarea id="content" name="content" rows={8} required className={`${inputClass} py-2 leading-relaxed`} />
            <p className="text-[13px] text-muted">
              Paste it word for word. The post is published exactly as pasted, without edits.
            </p>
          </Field>
        </div>
      </Section>

      <Section title="Post details" className="mt-10">
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="summary" className="sm:col-span-2">
            <textarea id="summary" name="summary" rows={2} required className={`${inputClass} py-2`} />
          </Field>
          <Field label="Location" htmlFor="location">
            <input id="location" name="location" placeholder="Quận 3, TP.HCM" className={`${inputClass} h-10`} />
          </Field>
        </div>
        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-ink">
            Topics <span className="ml-2 font-normal text-muted">also the post&apos;s tags, e.g. #Lừa đảo</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORY_LIST.map((c) => (
              <label
                key={c.value}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-3 py-1 text-[13px] text-ink has-checked:border-brand has-checked:bg-blip has-focus-visible:outline-2 has-focus-visible:outline-brand"
              >
                <input type="checkbox" name="categories" value={c.value} className="sr-only" />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-line pt-5">
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Creating…" : "Create draft"}
        </Button>
        <Link href="/admin/posts" className={buttonClass("secondary")}>
          Cancel
        </Link>
        <p className="text-[13px] text-muted">The post goes to Pending review and is not public yet.</p>
        {state.error && (
          <p role="alert" className="flex w-full items-start gap-1.5 text-sm text-danger">
            <WarningCircleIcon size={18} aria-hidden className="mt-px shrink-0" />
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
