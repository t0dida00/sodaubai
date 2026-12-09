import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";
/** `sm` is for actions inside table rows. */
export type ButtonSize = "md" | "sm";

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed";

const SIZES: Record<ButtonSize, string> = {
  md: "h-9 px-4 text-sm",
  sm: "h-8 px-3 text-[13px]",
};

const VARIANTS: Record<ButtonVariant, string> = {
  // One main action per area: solid brand green
  primary: "bg-brand text-white hover:bg-brand-dark disabled:bg-line disabled:text-faint",
  secondary:
    "border border-line-strong bg-white text-ink hover:border-ink disabled:border-line disabled:text-faint disabled:hover:border-line",
  // Destructive but reversible actions (reject, take down): outlined so they never compete with the main action
  danger:
    "border border-danger/40 bg-white text-danger hover:border-danger hover:bg-danger-soft disabled:border-line disabled:text-faint disabled:hover:bg-white",
};

/** Class string of a button, also used on links that look like buttons. */
export function buttonClass(variant: ButtonVariant = "secondary", className = "", size: ButtonSize = "md") {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`;
}

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={buttonClass(variant, className, size)} {...props} />;
}
