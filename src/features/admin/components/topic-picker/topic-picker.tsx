"use client";

import { useState, useTransition } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { CATEGORY_LIST } from "@/lib/categories";
import type { Topic } from "@/types/admin";
import { addTopic } from "../../actions";
import { inputClass } from "../fields";

/**
 * The post's topics, as chips an editor ticks. Beside the topics built into the code (CATEGORY_LIST) it lists the
 * ones editors have added, and the box at the end adds another: topics are shared by every post, so a new one shows
 * up in this list, in the filters and on the public site from then on. A name already in use gives back the topic
 * holding it rather than making a second one, so "Lừa đảo" typed by hand lands on the built-in topic.
 */
export function TopicPicker({ selected, custom = [] }: { selected: string[]; custom?: Topic[] }) {
  // The topics added during this visit, so a new one appears without waiting for the page to be fetched again
  const [added, setAdded] = useState<Topic[]>([]);
  const [ticked, setTicked] = useState<string[]>(selected);
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string>();
  const [adding, startAdding] = useTransition();

  const topics = [...CATEGORY_LIST, ...custom, ...added];

  const add = () => {
    const name = label.trim();
    if (!name) return;
    startAdding(async () => {
      const result = await addTopic(name);
      setError(result.error);
      if (result.error || !result.topic) return;
      const topic = result.topic;
      setLabel("");
      // A name already in use gives its topic back: tick it instead of listing it twice
      if (!topics.some((t) => t.value === topic.value)) setAdded((list) => [...list, topic]);
      setTicked((list) => (list.includes(topic.value) ? list : [...list, topic.value]));
    });
  };

  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-ink">
        Topics <span className="ml-2 font-normal text-muted">also the post&apos;s tags, e.g. #Lừa đảo</span>
      </legend>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {topics.map((c) => (
          <label key={c.value} className="relative">
            <input
              type="checkbox"
              name="categories"
              value={c.value}
              checked={ticked.includes(c.value)}
              onChange={(e) =>
                setTicked((list) => (e.target.checked ? [...list, c.value] : list.filter((v) => v !== c.value)))
              }
              className="peer sr-only"
            />
            <span className="inline-flex cursor-pointer rounded-full bg-surface px-3 py-1 text-sm text-ink transition hover:bg-line peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
              {c.label}
            </span>
          </label>
        ))}

        {/* Enter adds the topic; it must not submit the post's form, which is why this is not a submit button */}
        <span className="inline-flex items-center gap-1">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              add();
            }}
            disabled={adding}
            aria-label="New topic"
            placeholder="New topic…"
            className={`${inputClass} h-8 w-40 rounded-full py-1`}
          />
          <button
            type="button"
            onClick={add}
            disabled={adding || label.trim() === ""}
            aria-label="Add topic"
            title="Add topic"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink transition hover:bg-line disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <PlusIcon size={14} aria-hidden />
          </button>
        </span>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
