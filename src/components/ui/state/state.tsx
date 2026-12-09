import type { ReactNode } from "react";

export function State({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center text-muted">
      {icon}
      <p className="mt-2 font-semibold text-ink">{title}</p>
      <p className="mt-1 text-sm">{text}</p>
      {action}
    </div>
  );
}
