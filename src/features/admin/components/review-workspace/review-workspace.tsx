"use client";

import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Section } from "@/components/ui/section";
import { toast, withToast } from "@/components/ui/toast";
import {
  Button,
  buttonClass,
  type ButtonVariant,
} from "@/components/ui/button";
import { CATEGORY_LIST } from "@/lib/categories";
import {
  ADMIN_STATE_LABEL,
  DRAFT_PATIENCE_HOURS,
  STATE_ACTION_LABEL,
  STATE_DONE_LABEL,
  SYSTEM_ACTOR,
  VERIFY_STATUSES,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { AdminPost, AdminState, Removal } from "@/types/admin";
import { changeState, savePost, type ActionState } from "../../actions";
import { Field, inputClass, SelectBox } from "../fields";
import { MediaList } from "../media-list";
import { removalText } from "../../lib/removal";
import {
  NO_REMOVAL,
  RemovalReasonFields,
  removalReady,
} from "../post-state-actions";
import { StateBadge } from "../marks";
import { adminListHref } from "../../lib/list-params";

const FORM_ID = "post-form";

/**
 * Review screen of one post: title, an action bar that stays visible, the post exactly as crawled (text and media,
 * which is what gets published: nothing is edited or blurred), and the editable fields. `aside` (AI analysis, archive)
 * is rendered by the server page.
 *
 * The parent remounts this component (key) whenever the saved post changes, so after a save the form starts again
 * from the saved values and is no longer "dirty".
 */
export function ReviewWorkspace({
  post,
  aside,
}: {
  post: AdminPost;
  aside: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [dirty, setDirty] = useState(false);
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(
    withToast(savePost.bind(null, post.id), "Changes saved"),
    {},
  );

  // Ask before leaving the page with unsaved edits
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Submit without React's automatic form reset, so a rejected save keeps the editor's text
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => saveAction(fd));
  };

  const discard = () => {
    formRef.current?.reset();
    setDirty(false);
  };

  return (
    <>
      <div className="pt-5">
        {/*
          Back to the review queue, whatever the post's state is now (decided 2026-12-10; it used to follow the
          state, so publishing a post sent the editor to the Published tab). An editor works through the queue one
          post at a time, so after publishing or rejecting one the next one to read is in the queue, not in the tab
          the post has just moved to.
        */}
        <Link
          href={adminListHref("draft")}
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
        >
          <ArrowLeftIcon size={14} aria-hidden /> {ADMIN_STATE_LABEL.draft}
        </Link>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
          <StateBadge state={post.state} />
          <span className="font-medium text-ink">{post.source.group}</span>
          <time dateTime={post.postedAt}>{formatDateTime(post.postedAt)}</time>
          <a
            href={post.source.url}
            target="_blank"
            rel="ugc nofollow noopener noreferrer"
            className="inline-flex items-center gap-0.5 hover:text-ink hover:underline"
          >
            Original post <ArrowUpRightIcon size={12} weight="bold" aria-hidden />
          </a>
        </p>
        <h1 className="mt-2 max-w-[900px] text-[26px] font-bold leading-tight text-ink">
          {post.summary}
        </h1>
      </div>

      <ActionBar
        post={post}
        dirty={dirty}
        saving={saving}
        saveError={saveState.error}
        onDiscard={discard}
      />

      <form
        id={FORM_ID}
        ref={formRef}
        onSubmit={submit}
        onChange={() => setDirty(true)}
        noValidate
      >
        <Section title="Post" className="mt-6">
          <div className="mt-4 max-w-[760px]">
            {/* Who wrote it, as on the original post; the public page names them the same way */}
            <p className="mb-2 text-sm text-muted">
              Author:{" "}
              {post.author ? (
                <span className="font-semibold text-ink">{post.author}</span>
              ) : (
                <span className="text-faint">Unknown</span>
              )}
            </p>
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
              {post.content}
            </div>
            <MediaList media={post.media} />
          </div>
        </Section>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Section title="Post details">
            <PostFields post={post} onFilled={() => setDirty(true)} />
          </Section>
          <aside className="flex flex-col gap-8">{aside}</aside>
        </div>
      </form>
    </>
  );
}

/**
 * The editable fields. The post's text is not one of them. `onFilled` is called when a field was filled by a button
 * (a value set from code fires no change event, so the form would not know it has unsaved edits).
 */
function PostFields({
  post,
  onFilled,
}: {
  post: AdminPost;
  onFilled: () => void;
}) {
  const subjectName = useRef<HTMLInputElement>(null);
  const subjectKind = useRef<HTMLInputElement>(null);
  // "Accept": the participants the AI found become the subject's name; the kind is left for the editor to type
  const acceptParticipants = () => {
    if (!subjectName.current) return;
    subjectName.current.value = post.participants.join(", ");
    onFilled();
    subjectKind.current?.focus();
  };
  return (
    <div className="mt-4 flex flex-col gap-5">
      <Field label="Title" hint="up to 300 characters" htmlFor="summary">
        <textarea
          id="summary"
          name="summary"
          defaultValue={post.summary}
          rows={3}
          maxLength={300}
          className={`${inputClass} resize-y py-2 leading-snug`}
        />
      </Field>

      <fieldset className="min-w-0">
        <legend className="text-sm font-semibold text-ink">
          Subject <span className="font-normal text-muted">(the kind is optional: the first name is used when it is empty)</span>
        </legend>
        <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <input
            ref={subjectName}
            name="subjectName"
            aria-label="Subject name"
            placeholder="Name, e.g. Spa mẫu K"
            defaultValue={post.subject?.name ?? ""}
            className={`${inputClass} h-9`}
          />
          <input
            ref={subjectKind}
            name="subjectKind"
            aria-label="Subject kind"
            placeholder="Kind, e.g. Spa (optional)"
            defaultValue={post.subject?.kind ?? ""}
            className={`${inputClass} h-9`}
          />
        </div>
      </fieldset>

      <Field label="Location" htmlFor="location">
        <input
          id="location"
          name="location"
          defaultValue={post.location}
          className={`${inputClass} h-9`}
        />
      </Field>

      {/* Found by the analysis agent; shown to editors only and not public. "Accept" copies them into Subject. */}
      <div>
        <p className="text-sm font-semibold text-ink">
          Parties involved{" "}
          <span className="ml-2 font-normal text-muted">
            found by AI in the post&apos;s text
          </span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="min-w-0 text-sm text-ink">
            {post.participants.length > 0 ? (
              post.participants.join(", ")
            ) : (
              <span className="text-faint">None</span>
            )}
          </p>
          {post.participants.length > 0 && (
            <Button
              size="sm"
              onClick={acceptParticipants}
              title="Copy the parties involved into Subject"
            >
              Accept
            </Button>
          )}
        </div>
      </div>

      <fieldset className="min-w-0">
        <legend className="text-sm font-semibold text-ink">
          Topics{" "}
          <span className="ml-2 font-normal text-muted">
            also the post&apos;s tags, e.g. #Lừa đảo
          </span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {CATEGORY_LIST.map((c) => (
            <label key={c.value} className="relative">
              <input
                type="checkbox"
                name="categories"
                value={c.value}
                defaultChecked={post.categories.includes(c.value)}
                className="peer sr-only"
              />
              <span className="inline-flex cursor-pointer rounded-full bg-surface px-3 py-1 text-sm text-ink transition hover:bg-line peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
                {c.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SelectField
          label="Verification"
          name="status"
          value={post.status}
          options={VERIFY_STATUSES}
        />
      </div>
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Field label={label} htmlFor={name}>
      <SelectBox id={name} name={name} defaultValue={value} className="h-9">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </SelectBox>
    </Field>
  );
}

/** Variant of the button moving a post to each state: the main action is solid, the others outlined. */
const STATE_BUTTON: Record<AdminState, ButtonVariant> = {
  published: "primary",
  draft: "secondary",
  rejected: "danger",
  removed: "danger",
};

/** States that change what the public sees: they need a confirmation. */
const NEEDS_CONFIRM: AdminState[] = ["published", "removed"];

/**
 * Sticky bar under the header: what state the post is in and what can be done next. While the form has unsaved edits
 * it only offers Save/Discard, so a post is never published with edits the editor has not saved.
 */
function ActionBar({
  post,
  dirty,
  saving,
  saveError,
  onDiscard,
}: {
  post: AdminPost;
  dirty: boolean;
  saving: boolean;
  saveError?: string;
  onDiscard: () => void;
}) {
  const [confirming, setConfirming] = useState<AdminState | null>(null);
  const [removal, setRemoval] = useState<Removal>(NO_REMOVAL);
  const [stateError, setStateError] = useState<string>();
  const [moving, startMove] = useTransition();
  const error = dirty ? saveError : stateError;

  const move = (to: AdminState) =>
    startMove(async () => {
      const result = await (to === "removed" ? changeState(post.id, post.state, to, removal) : changeState(post.id, post.state, to));
      setStateError(result.error);
      setConfirming(null);
      if (!result.error) toast(STATE_DONE_LABEL[to]);
    });

  let message: ReactNode;
  let buttons: ReactNode;
  if (dirty) {
    message = (
      <span className="font-semibold text-warn">
        You have unsaved changes. Save them before changing the post&apos;s state.
      </span>
    );
    buttons = (
      <>
        <Button onClick={onDiscard} disabled={saving}>
          Discard changes
        </Button>
        <Button
          type="submit"
          form={FORM_ID}
          variant="primary"
          disabled={saving}
        >
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </>
    );
  } else if (confirming) {
    message =
      confirming === "published" ? (
        <span className="text-ink">
          <b>Publish this post?</b> It shows at once on the public site,
          word for word with its original images and videos.
        </span>
      ) : (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-ink">
          <span>
            <b>Deny this post and take it off the public site?</b> It can be republished later.
          </span>
          <RemovalReasonFields value={removal} onChange={setRemoval} />
        </span>
      );
    buttons = (
      <>
        <Button onClick={() => setConfirming(null)} disabled={moving}>
          Cancel
        </Button>
        <Button
          variant={STATE_BUTTON[confirming]}
          onClick={() => move(confirming)}
          disabled={
            moving || (confirming === "removed" && !removalReady(removal))
          }
        >
          {moving
            ? "Working…"
            : confirming === "published"
              ? "Confirm publish"
              : "Confirm deny"}
        </Button>
      </>
    );
  } else {
    message = <StateSummary post={post} />;
    // Main action last, at the right edge
    const order = [...post.allowedStates].sort(
      (a, b) => Number(a === "published") - Number(b === "published"),
    );
    buttons = (
      <>
        {post.state === "published" && (
          <Link
            href={`/posts/${post.id}`}
            target="_blank"
            className={buttonClass("secondary")}
          >
            View public page{" "}
            <ArrowUpRightIcon size={12} weight="bold" aria-hidden />
          </Link>
        )}
        {order.map((to) => (
          <Button
            key={to}
            variant={STATE_BUTTON[to]}
            disabled={moving}
            onClick={() =>
              NEEDS_CONFIRM.includes(to) ? setConfirming(to) : move(to)
            }
          >
            {to === "published" && post.state === "removed"
              ? "Republish"
              : STATE_ACTION_LABEL[to]}
          </Button>
        ))}
      </>
    );
  }

  return (
    <div className="sticky top-14 z-20 -mx-4 lg:top-0 mt-5 border-y border-line bg-white px-4 py-3 sm:-mx-8 sm:px-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 text-sm" aria-live="polite">
          {message}
          {error && (
            <p
              role="alert"
              className="mt-1 flex items-start gap-1.5 text-danger"
            >
              <WarningCircleIcon
                size={18}
                aria-hidden
                className="mt-px shrink-0"
              />
              {error}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">{buttons}</div>
      </div>
    </div>
  );
}

/** One line on where the post stands, plus the last editorial action. */
function StateSummary({ post }: { post: AdminPost }) {
  const text: Record<AdminState, string> = {
    draft:
      post.origin === "manual"
        ? "Not public."
        : `Not public. If nobody handles it within ${DRAFT_PATIENCE_HOURS} hours, it is rejected automatically.`,
    published: post.publishedAt
      ? `Public since ${formatDateTime(post.publishedAt)}.`
      : "Public.",
    rejected:
      "Rejected, not public. The post is deleted for good 48 hours after it was rejected.",
    removed: `Revoked: off the public site.${post.removal ? ` Reason: ${removalText(post.removal)}.` : ""} The post is deleted for good 48 hours after it was revoked.`,
  };
  const last = post.history[0];
  return (
    <span className="text-muted">
      <span className="font-semibold text-ink">{text[post.state]}</span>
      {last &&
        ` Last action: ${last.editor || SYSTEM_ACTOR}, ${formatDateTime(last.at)}.`}
    </span>
  );
}
