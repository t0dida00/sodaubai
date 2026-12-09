/** Topic tag: light gray background, regular text — visible enough to scan quickly without overpowering the title. */
export function TagChip({ label }: { label: string }) {
  return <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-ink">#{label}</span>;
}
