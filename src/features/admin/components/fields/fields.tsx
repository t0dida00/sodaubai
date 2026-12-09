import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

/**
 * Shared look of text inputs, textareas and selects in the admin forms (same as components/ui/select). The text is
 * 16px (text-base): below that, Safari on iPhone zooms the page in when a field gets the focus. Keep every field at
 * 16px or more.
 */
export const inputClass =
  "w-full rounded-lg border border-line-strong bg-white px-3 text-base text-ink outline-none transition placeholder:text-faint " +
  "focus:border-brand focus:ring-2 focus:ring-brand/15";

/**
 * Icons inside a control sit 12px from its edge, the same inset as the text (px-3), and the text keeps clear of them:
 * `pr-9` / `pl-9` = 12px inset + the icon + an 8px gap. Every dropdown and icon input follows this.
 */
export const selectClass = `${inputClass} cursor-pointer appearance-none pr-9`;

/** The caret of a dropdown: put it after a `<select className={selectClass}>` inside a `relative` wrapper. */
export function SelectCaret() {
  return <CaretDownIcon size={14} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink" />;
}

/** A dropdown with the shared look: the native arrow is replaced by SelectCaret, aligned with the text padding. */
export function SelectBox({ className = "", children, ...rest }: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="relative block">
      <select {...rest} className={`${selectClass} ${className}`}>
        {children}
      </select>
      <SelectCaret />
    </span>
  );
}

/** A labeled form control; `hint` sits under the label in small gray text. */
export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
        {hint && <span className="ml-2 font-normal text-muted">{hint}</span>}
      </label>
      {children}
    </div>
  );
}
