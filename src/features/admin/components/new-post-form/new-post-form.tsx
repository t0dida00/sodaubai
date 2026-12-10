"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, type FormEvent } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { toast } from "@/components/ui/toast";
import type { Channel, Topic } from "@/types/admin";
import { createPost, type ActionState } from "../../actions";
import { Field, inputClass, SelectBox } from "../fields";
import { TopicPicker } from "../topic-picker";

/**
 * Manual post: the editor pastes a post they found. It becomes a draft and opens in the normal review screen; it is
 * published as pasted, like a crawled post.
 */
export function NewPostForm({
  channels,
  defaultUrl,
  customTopics = [],
}: {
  channels: Channel[];
  defaultUrl?: string;
  /** Topics editors have added, listed beside the built-in ones. */
  customTopics?: Topic[];
}) {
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
        <div className="mt-4">
          <TopicPicker selected={[]} custom={customTopics} />
        </div>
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
