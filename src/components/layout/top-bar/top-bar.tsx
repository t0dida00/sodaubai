import type { ReactNode } from "react";
import { Brand } from "@/components/layout/brand";

/** Top bar for subpages: logo on the left, search box (if any) fills the rest. */
export function TopBar({ search }: { search?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-8 sm:px-8">
        <Brand />
        {search && <div className="w-full max-w-[640px]">{search}</div>}
      </div>
    </header>
  );
}
