"use client";

import { CaretDownIcon } from "@phosphor-icons/react";

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm text-muted sm:flex-row sm:items-center sm:gap-2">
      {label}
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-line-strong bg-white pl-3 pr-9 text-base text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 sm:w-32"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {/* 12px from the edge, the same inset as the text; pr-9 keeps the text clear of it */}
        <CaretDownIcon size={14} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink" />
      </span>
    </label>
  );
}
