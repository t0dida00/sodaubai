import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Building blocks of the landing pages (home, /gioi-thieu, /huong-dan, /chu-de, /faq): a cream canvas carrying
 * white rounded cards. Only these pages use them; search, post and admin pages keep the flat newspaper look.
 */

/**
 * Wrapper of a landing page's sections. The warm palette itself comes from the `(site)` layout, which puts every
 * public page inside `.landing` (see globals.css); this only takes the free space above the footer.
 */
export function LandingPage({ children }: { children: ReactNode }) {
  return <div className="flex-1">{children}</div>;
}

/**
 * One section as a white rounded card on the cream canvas. `tone="plain"` drops the card and sits straight on the
 * canvas, for a section that should breathe (the stats strip, a call to action).
 */
export function Band({
  id,
  tone = "card",
  className = "",
  children,
}: {
  id?: string;
  tone?: "card" | "plain";
  className?: string;
  children: ReactNode;
}) {
  /*
   * A plain band carries no inner padding, so its text starts exactly where a card's left edge does: the cards and
   * the loose text below them line up on one vertical rule. A card keeps its padding, so its own text sits further
   * in — the edge is what the eye follows down the page, not the words inside the card.
   */
  const inner =
    tone === "card"
      ? "rounded-2xl bg-card p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      : "py-10 sm:py-14";
  return (
    // 64px gutters on either side of the content on a wide screen; narrower on a phone, where 64px leaves no room
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="w-full px-4 py-3 sm:px-16">
      <div className={`${inner} ${className}`}>{children}</div>
    </section>
  );
}

/**
 * The small pill above a section's title ("Hỏi đáp nhanh"). Every badge looks the same whatever the section's tone,
 * so a page does not read as several unrelated colour schemes; `tone` only colours the headline below it.
 */
export function Badge({ children }: { children: ReactNode; tone?: "brand" | "accent" }) {
  return (
    <span className="inline-flex items-center rounded-full bg-sand px-3 py-1 text-[13px] font-medium text-flame-ink">
      {children}
    </span>
  );
}

/**
 * A section's headline, in two parts: `children` in ink and `highlight` in the accent colour on the next line.
 * `id` must match its Band's, so the section's aria-labelledby finds it.
 */
export function BandTitle({
  id,
  highlight,
  tone = "brand",
  children,
}: {
  id?: string;
  highlight?: string;
  tone?: "brand" | "accent";
  children: ReactNode;
}) {
  return (
    <h2 id={id ? `${id}-title` : undefined} className="text-[26px] font-bold leading-tight text-bark sm:text-[34px]">
      {children}
      {highlight && (
        <>
          <br />
          <span className={tone === "accent" ? "text-accent" : "text-flame"}>{highlight}</span>
        </>
      )}
    </h2>
  );
}

/** Lead paragraph under a headline. */
export function BandLead({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[15px] leading-relaxed text-bark-soft ${className}`}>{children}</p>;
}

/**
 * The landing pages' main button: a dark brown pill that softens on hover. `tone="accent"` gives the second,
 * quieter kind — the same shape in beige with dark text, for the button beside a primary one.
 */
export function LandingLink({
  href,
  children,
  tone = "brand",
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: "brand" | "accent";
  /** Lets a caller size the button, e.g. a pair sharing a row half and half. */
  className?: string;
}) {
  const color =
    tone === "accent" ? "bg-sand text-bark hover:bg-sand/70" : "bg-flame text-white hover:bg-flame/85";
  return (
    <Link
      href={href}
      // Padding rather than a fixed height, so the label sits in the middle of a roomier button
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-2xl px-7 py-3.5 text-[15px] font-semibold transition ${color} ${className}`}
    >
      {children}
    </Link>
  );
}

/**
 * Tints a step card gets, in order: each card fades from its own colour to white, so a row of them reads as one
 * sequence rather than three identical boxes.
 */
const STEP_TINT = [
  "bg-linear-to-b from-tint-amber to-card",
  "bg-linear-to-b from-tint-rose to-card",
  "bg-linear-to-b from-tint-mint to-card",
  "bg-linear-to-b from-tint-lilac to-card",
];

/** A numbered step card ("Bước 01"), tinted by its place in the row. */
export function StepCard({
  step,
  title,
  children,
  chips = [],
  icon,
}: {
  step: number;
  title: string;
  children: ReactNode;
  chips?: string[];
  icon?: ReactNode;
}) {
  return (
    <li className={`flex flex-col rounded-lg border border-line-warm p-6 ${STEP_TINT[(step - 1) % STEP_TINT.length]}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center rounded-full bg-bark px-3 py-1 text-[13px] font-medium text-white">
          Bước {String(step).padStart(2, "0")}
        </span>
        {icon && (
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand text-bark">
            {icon}
          </span>
        )}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-bark">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-bark-soft">{children}</p>
      {chips.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2 border-t border-line-warm pt-4">
          {chips.map((c) => (
            <li key={c} className="rounded-full border border-line-warm bg-card px-3 py-1 text-[13px] text-bark-soft">
              {c}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** A numbered row of the "how it works" list: a dark circled number, a title, a line of text and a badge. */
export function NumberedRow({
  n,
  title,
  badge,
  children,
}: {
  n: number;
  title: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-start gap-4 rounded-lg border border-line-warm bg-linear-to-r from-canvas to-card p-6">
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-bark text-sm font-semibold text-white"
      >
        {String(n).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-semibold text-bark">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-bark-soft">{children}</p>
      </div>
      {badge && (
        <span className="hidden shrink-0 rounded-full bg-sand px-3 py-1 text-[13px] text-flame-ink sm:inline-block">
          {badge}
        </span>
      )}
    </li>
  );
}

/**
 * A plain fact card with a tinted gradient, used for lists of points (the site's limits, habits worth having). The
 * tint rotates by `index` so a grid of them is not one flat colour.
 */
export function PointCard({
  title,
  index = 0,
  heading: Heading = "h3",
  children,
}: {
  title: string;
  index?: number;
  heading?: "h2" | "h3";
  children: ReactNode;
}) {
  return (
    <li className={`rounded-lg border border-line-warm p-6 ${STEP_TINT[index % STEP_TINT.length]}`}>
      <Heading className="text-[15px] font-semibold text-bark">{title}</Heading>
      <p className="mt-2 text-sm leading-relaxed text-bark-soft">{children}</p>
    </li>
  );
}

/** One question of a FAQ list: a native <details>, so it opens before JavaScript loads. */
export function Question({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group rounded-lg border border-line-warm bg-linear-to-r from-canvas to-card p-6 open:from-tint-lilac open:to-card">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-bark">
        {q}
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sand text-lg leading-none text-bark-soft transition group-open:rotate-45 group-open:bg-accent group-open:text-white"
        >
          +
        </span>
      </summary>
      <div className="mt-3 text-sm leading-relaxed text-bark-soft">{children}</div>
    </details>
  );
}
