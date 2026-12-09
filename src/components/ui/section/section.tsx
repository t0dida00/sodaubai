import { useId, type ReactNode } from "react";

/**
 * A frameless content section: starts with a thin 1px gray rule above the title (like sections in a newspaper).
 * The rule also separates sections, so no card or surrounding border is needed.
 */
export function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={className}>
      <SectionTitle id={id}>{title}</SectionTitle>
      {children}
    </section>
  );
}

/** Section title: thin 1px gray rule above, same font size and spacing to content in every section. */
export function SectionTitle({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="border-t border-line pt-2.5 text-[17px] font-bold text-ink">
      {children}
    </h2>
  );
}
