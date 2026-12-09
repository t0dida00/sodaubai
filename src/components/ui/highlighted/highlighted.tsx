import { highlight } from "@/features/search/lib/highlight";

/** Render text, highlighting segments that match the keywords (diacritic-insensitive). */
export function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((s, i) =>
        s.match ? (
          <mark key={i} className="rounded-[3px] bg-blip text-inherit">
            {s.text}
          </mark>
        ) : (
          s.text
        ),
      )}
    </>
  );
}
